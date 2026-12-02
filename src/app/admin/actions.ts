"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { checkPassword, endSession, isAdmin, startSession } from "@/lib/admin/auth";
import { getStore } from "@/lib/booking/store";
import { isValidDate, toMin } from "@/lib/booking/time";
import type { BookingStatus } from "@/lib/booking/types";
import { notifyBooking } from "@/lib/notify";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import type { Salon } from "@/lib/salon/types";

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
  const store = getStore();
  if (!store) throw new Error("No database configured.");
  return store;
}

export async function login(form: FormData) {
  const ip = clientIp(await headers());
  if (rateLimited(`admin-login:${ip}`, 8, 15 * 60_000)) redirect("/admin?error=locked");
  if (!checkPassword(String(form.get("password") ?? ""))) redirect("/admin?error=1");
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin");
}

const STATUSES: BookingStatus[] = ["confirmed", "completed", "no_show", "cancelled"];

export async function setStatus(form: FormData) {
  const store = await guard();
  const ref = String(form.get("ref") ?? "");
  const status = String(form.get("status") ?? "") as BookingStatus;
  if (!ref || !STATUSES.includes(status)) return;
  const before = await store.getByRef(ref);
  const updated = await store.update(ref, { status });
  if (updated && status === "cancelled" && before?.status === "confirmed") {
    const logs = await notifyBooking(updated, "cancellation");
    if (logs.length) await store.update(ref, { notifications: [...updated.notifications, ...logs] });
  }
  revalidatePath("/admin");
}

export async function addBlock(form: FormData) {
  const store = await guard();
  const date = String(form.get("date") ?? "");
  const from = String(form.get("from") ?? "");
  const to = String(form.get("to") ?? "");
  if (!isValidDate(date) || !/^\d\d:\d\d$/.test(from) || !/^\d\d:\d\d$/.test(to) || toMin(to) <= toMin(from)) {
    redirect("/admin/blocks?error=1");
  }
  await store.addBlock({
    id: randomUUID(),
    date,
    startMin: toMin(from),
    endMin: toMin(to),
    stylistId: String(form.get("stylistId") || "") || null,
    reason: String(form.get("reason") ?? "").slice(0, 120) || undefined,
    createdAt: new Date().toISOString(),
  });
  revalidatePath("/admin/blocks");
  redirect("/admin/blocks?saved=1");
}

export async function removeBlock(form: FormData) {
  const store = await guard();
  await store.removeBlock(String(form.get("id") ?? ""));
  revalidatePath("/admin/blocks");
}

const hhmm = z.string().regex(/^\d\d:\d\d$/);
const id = z.string().regex(/^[a-z0-9-]{1,64}$/, "IDs use lowercase letters, numbers and dashes.");
const settingsSchema = z.object({
  verified: z.boolean(),
  pricesVerified: z.boolean().optional(),
  categories: z.array(z.object({ id, label: z.string().min(1).max(40) })).min(1),
  services: z.array(
    z.object({
      id,
      categoryId: id,
      name: z.string().min(1).max(120),
      group: z.string().max(80).optional(),
      label: z.string().max(80).optional(),
      durationMin: z.number().int().min(5).max(600),
      price: z.number().min(0).max(1_000_000),
      priceFrom: z.boolean().optional(),
      included: z.string().max(400).optional(),
      signature: z.boolean().optional(),
    }),
  ),
  addOns: z.array(z.object({ id, name: z.string().min(1).max(80), durationMin: z.number().int().min(0).max(240), price: z.number().min(0), categoryIds: z.array(id) })),
  stylists: z.array(
    z.object({
      id,
      name: z.string().min(1).max(60),
      speciality: z.string().max(80),
      years: z.number().int().min(0).max(80).optional(),
      photo: z.string().max(200).optional(),
      serviceIds: z.array(id).optional(),
    }),
  ),
  hours: z.record(z.string(), z.object({ open: hhmm, close: hhmm }).nullable()),
  closures: z.array(z.string().refine(isValidDate)),
  rules: z.object({
    slotIntervalMin: z.number().int().min(5).max(120),
    bufferMin: z.number().int().min(0).max(120),
    bookingWindowDays: z.number().int().min(1).max(60),
    minNoticeMin: z.number().int().min(0).max(2880),
    cancelCutoffMin: z.number().int().min(0).max(2880),
    maxActiveBookingsPerPhone: z.number().int().min(1).max(20),
    capacity: z.number().int().min(1).max(50),
    allowStylistChoice: z.boolean(),
  }),
});

export async function saveSettings(json: string): Promise<{ ok: boolean; error?: string }> {
  const store = await guard();
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: "Invalid data." };
  }
  const parsed = settingsSchema.safeParse(data);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(" › ")}: ${i.message}` };
  }
  const s = parsed.data as unknown as Salon;
  const catIds = new Set(s.categories.map((c) => c.id));
  if (s.services.some((x) => !catIds.has(x.categoryId))) return { ok: false, error: "A service points to a category that doesn't exist." };
  if (new Set(s.services.map((x) => x.id)).size !== s.services.length) return { ok: false, error: "Two services share the same ID." };
  for (const [d, h] of Object.entries(s.hours)) if (h && toMin(h.close) <= toMin(h.open)) return { ok: false, error: `Closing time must be after opening time (day ${d}).` };
  await store.saveSettings(s);
  revalidatePath("/", "layout");
  return { ok: true };
}
