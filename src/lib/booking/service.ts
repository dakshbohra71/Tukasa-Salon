import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { notifyBooking } from "@/lib/notify";
import { site } from "@/lib/salon/content";
import { bookingAvailability, getSalon } from "@/lib/salon/settings";
import type { Salon } from "@/lib/salon/types";
import { freeStylistsAt, isWithinWindow, nearestSlots, slotsFor } from "./availability";
import { getStore, type Store } from "./store";
import { isValidDate, salonNow, toInstant } from "./time";
import type { Booking, BookingItem } from "./types";

export class BookingError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = "invalid",
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

/** Indian mobile → +91XXXXXXXXXX, or null. */
export function normalizePhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const REF_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newRef = () => "TKS-" + Array.from(randomBytes(6), (b) => REF_CHARS[b % REF_CHARS.length]).join("");
export const manageUrl = (ref: string, token: string) => `${site.url}/book/confirmation/${ref}?t=${encodeURIComponent(token)}`;

/* ------------------------------------------------------------------ cart */

export function resolveCart(salon: Salon, serviceIds: string[], addOnIds: string[]) {
  const services = serviceIds.map((id) => salon.services.find((s) => s.id === id));
  if (!services.length || services.some((s) => !s)) throw new BookingError("One of the selected services is no longer available.");
  const categoryIds = new Set(services.map((s) => s!.categoryId));
  const addOns = addOnIds.map((id) => salon.addOns.find((a) => a.id === id));
  if (addOns.some((a) => !a || !a.categoryIds.some((c) => categoryIds.has(c)))) {
    throw new BookingError("One of the selected add-ons isn't available with these services.");
  }
  const items: BookingItem[] = [
    ...services.map((s) => ({ kind: "service" as const, id: s!.id, name: s!.name, durationMin: s!.durationMin, price: s!.price, priceFrom: s!.priceFrom })),
    ...addOns.map((a) => ({ kind: "addon" as const, id: a!.id, name: a!.name, durationMin: a!.durationMin, price: a!.price })),
  ];
  return {
    items,
    durationMin: items.reduce((n, i) => n + i.durationMin, 0),
    total: items.reduce((n, i) => n + i.price, 0),
    totalFrom: items.some((i) => i.priceFrom),
  };
}

/* ------------------------------------------------------------------ availability */

export function requireStore(): Store {
  const store = getStore();
  if (!store) throw new BookingError("Online booking isn't available right now.", 503, "unavailable");
  return store;
}

export async function availability(salon: Salon, q: { serviceIds: string[]; addOnIds: string[]; stylist: string; date: string }) {
  const store = requireStore();
  const cart = resolveCart(salon, q.serviceIds, q.addOnIds);
  const [bookings, blocks] = await Promise.all([store.listByDate(q.date), store.listBlocks(q.date)]);
  const ctx = { salon, date: q.date, durationMin: cart.durationMin, serviceIds: q.serviceIds, stylist: q.stylist, bookings, blocks };
  return { cart, ctx, slots: slotsFor(ctx) };
}

export async function nextAvailable(salon: Salon, q: { serviceIds: string[]; addOnIds: string[]; stylist: string; fromDate?: string }) {
  const now = salonNow();
  for (let i = 0; i < salon.rules.bookingWindowDays; i++) {
    const date = new Date(Date.parse(`${now.date}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10);
    if (q.fromDate && date < q.fromDate) continue;
    const { slots } = await availability(salon, { ...q, date });
    const first = slots.find((s) => s.available);
    if (first) return { date, startMin: first.startMin };
  }
  return null;
}

/* ------------------------------------------------------------------ create */

export const bookingInput = z.object({
  serviceIds: z.array(z.string().min(1).max(64)).min(1, "Please choose at least one service.").max(8),
  addOnIds: z.array(z.string().min(1).max(64)).max(8).default([]),
  stylist: z.string().min(1).max(64).default("any"),
  date: z.string().refine(isValidDate, "Please choose a valid date."),
  startMin: z.number().int().min(0).max(1439),
  name: z.string().trim().min(2, "Please enter your name.").max(60, "Please keep your name under 60 characters."),
  phone: z.string().max(20),
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please enter a valid email address."),
  notes: z.string().trim().max(500).optional(),
  whatsappOptIn: z.boolean().default(true),
  idempotencyKey: z.string().min(8).max(100),
});

function checkOpen(salon: Salon) {
  const a = bookingAvailability(salon);
  if (!a.open) throw new BookingError("Online booking isn't open yet.", 503, "closed");
}

export async function createBooking(raw: unknown) {
  const parsed = bookingInput.safeParse(raw);
  if (!parsed.success) throw new BookingError(parsed.error.issues[0]?.message ?? "Invalid booking details.");
  const input = parsed.data;
  const salon = await getSalon();
  checkOpen(salon);
  const store = requireStore();

  const phone = normalizePhone(input.phone);
  if (!phone) throw new BookingError("Please enter a valid 10-digit mobile number.");
  if (input.stylist !== "any" && (!salon.rules.allowStylistChoice || !salon.stylists.some((s) => s.id === input.stylist))) {
    throw new BookingError("That stylist isn't available for online booking.");
  }
  // A retried submission (double tap, flaky network) returns the original booking first.
  const mineAll = await store.listByPhone(phone);
  const dup = mineAll.find((b) => b.idempotencyKey === input.idempotencyKey);
  if (dup) return { booking: dup, token: null as string | null };

  const now = salonNow();
  if (!isWithinWindow(salon, input.date, now)) throw new BookingError("Please choose a date within the booking window.");

  const { cart, ctx, slots } = await availability(salon, input);
  const slot = slots.find((s) => s.startMin === input.startMin);
  const taken = () =>
    new BookingError("That slot was just booked. Here are the nearest available times.", 409, "slot_taken", {
      nearest: nearestSlots(ctx, input.startMin),
    });
  if (!slot?.available) throw taken();

  // Per-number limits
  const mine = mineAll.filter(
    (b) => b.status === "confirmed" && toInstant(b.date, b.endMin).getTime() > Date.now(),
  );
  const endMin = input.startMin + cart.durationMin;
  if (mine.some((b) => b.date === input.date && b.startMin < endMin && input.startMin < b.endMin)) {
    throw new BookingError("You already have an appointment at this time.", 409, "duplicate");
  }
  if (mine.length >= salon.rules.maxActiveBookingsPerPhone) {
    throw new BookingError(`You already have ${mine.length} upcoming appointments. Please contact the salon to book more.`, 409, "limit");
  }

  const token = randomBytes(24).toString("base64url");
  const base: Omit<Booking, "ref" | "stylistId"> = {
    idempotencyKey: input.idempotencyKey,
    status: "confirmed",
    createdAt: new Date().toISOString(),
    ...cart,
    date: input.date,
    startMin: input.startMin,
    endMin,
    stylistChoice: input.stylist === "any" ? "any" : "specific",
    name: input.name,
    phone,
    email: input.email ?? null,
    notes: input.notes || null,
    whatsappOptIn: input.whatsappOptIn,
    tokenHash: sha256(token),
    notifications: [],
    reminders: {},
  };

  // Try each free stylist (or capacity mode) until the atomic insert succeeds.
  const check = { capacity: salon.stylists.length ? null : salon.rules.capacity, bufferMin: salon.rules.bufferMin };
  for (const stylistId of freeStylistsAt(ctx, input.startMin)) {
    const booking: Booking = { ...base, ref: newRef(), stylistId };
    const res = await store.insertIfFree(booking, check);
    if (res.status === "duplicate") return { booking: res.booking, token: null as string | null };
    if (res.status === "ok") {
      const logs = await notifyBooking(booking, "confirmation", manageUrl(booking.ref, token));
      if (logs.length) await store.update(booking.ref, { notifications: logs });
      return { booking: { ...booking, notifications: logs }, token };
    }
  }
  // Re-read so the suggestions reflect the booking that just won the race.
  const fresh = await availability(salon, input);
  throw new BookingError("That slot was just booked. Here are the nearest available times.", 409, "slot_taken", {
    nearest: nearestSlots(fresh.ctx, input.startMin),
  });
}

/* ------------------------------------------------------------------ manage */

export async function getBookingWithToken(ref: string, token: string | undefined) {
  if (!token) return null;
  const store = getStore();
  if (!store) return null;
  const b = await store.getByRef(ref);
  if (!b) return null;
  const a = Buffer.from(b.tokenHash, "hex");
  const t = Buffer.from(sha256(token), "hex");
  return a.length === t.length && timingSafeEqual(a, t) ? b : null;
}

export const canChange = (salon: Salon, b: Booking, nowMs = Date.now()) =>
  b.status === "confirmed" && toInstant(b.date, b.startMin).getTime() - nowMs >= salon.rules.cancelCutoffMin * 60_000;

export async function cancelBooking(ref: string, token: string) {
  const salon = await getSalon();
  const store = requireStore();
  const b = await getBookingWithToken(ref, token);
  if (!b) throw new BookingError("Booking not found.", 404, "not_found");
  if (b.status === "cancelled") return b;
  if (!canChange(salon, b)) throw new BookingError("This appointment can no longer be cancelled online. Please contact the salon.", 409, "too_late");
  const updated = (await store.update(ref, { status: "cancelled" }))!;
  const logs = await notifyBooking(updated, "cancellation");
  if (logs.length) await store.update(ref, { notifications: [...updated.notifications, ...logs] });
  return updated;
}

export const rescheduleInput = z.object({
  token: z.string().min(10),
  date: z.string().refine(isValidDate),
  startMin: z.number().int().min(0).max(1439),
});

export async function rescheduleBooking(ref: string, raw: unknown) {
  const parsed = rescheduleInput.safeParse(raw);
  if (!parsed.success) throw new BookingError("Invalid request.");
  const { token, date, startMin } = parsed.data;
  const salon = await getSalon();
  checkOpen(salon);
  const store = requireStore();
  const b = await getBookingWithToken(ref, token);
  if (!b) throw new BookingError("Booking not found.", 404, "not_found");
  if (!canChange(salon, b)) throw new BookingError("This appointment can no longer be changed online. Please contact the salon.", 409, "too_late");

  const serviceIds = b.items.filter((i) => i.kind === "service").map((i) => i.id);
  const addOnIds = b.items.filter((i) => i.kind === "addon").map((i) => i.id);
  const stylist = b.stylistChoice === "specific" && b.stylistId ? b.stylistId : "any";
  const { ctx, slots } = await availability(salon, { serviceIds, addOnIds, stylist, date });
  // the booking's own current slot shouldn't block its move
  const others = { ...ctx, bookings: ctx.bookings.filter((x) => x.ref !== ref) };
  const ok = slots.find((s) => s.startMin === startMin)?.available || freeStylistsAt(others, startMin).length > 0;
  if (!ok) throw new BookingError("That slot was just booked. Here are the nearest available times.", 409, "slot_taken", { nearest: nearestSlots(others, startMin) });

  const check = { capacity: salon.stylists.length ? null : salon.rules.capacity, bufferMin: salon.rules.bufferMin };
  for (const stylistId of freeStylistsAt(others, startMin)) {
    const res = await store.moveIfFree(ref, { date, startMin, endMin: startMin + b.durationMin, stylistId }, check);
    if (res === "ok") {
      const moved = (await store.getByRef(ref))!;
      const logs = await notifyBooking(moved, "reschedule", manageUrl(ref, token));
      if (logs.length) await store.update(ref, { notifications: [...moved.notifications, ...logs] });
      return moved;
    }
  }
  throw new BookingError("That slot was just booked. Here are the nearest available times.", 409, "slot_taken", { nearest: nearestSlots(others, startMin) });
}

/* ------------------------------------------------------------------ reminders (cron) */

export async function sendDueReminders(nowMs = Date.now()) {
  const store = requireStore();
  const today = salonNow(nowMs).date;
  const tomorrow = salonNow(nowMs + 864e5 * 2).date;
  const upcoming = (await store.listRange(today, tomorrow)).filter((b) => b.status === "confirmed");
  let sent = 0;
  for (const b of upcoming) {
    const mins = (toInstant(b.date, b.startMin).getTime() - nowMs) / 60_000;
    const due = !b.reminders.h24 && mins <= 25 * 60 && mins > 3 * 60 ? "reminder_24h" : !b.reminders.h2 && mins <= 150 && mins > 0 ? "reminder_2h" : null;
    if (!due) continue;
    const logs = await notifyBooking(b, due);
    await store.update(b.ref, {
      notifications: [...b.notifications, ...logs],
      reminders: { ...b.reminders, [due === "reminder_24h" ? "h24" : "h2"]: new Date(nowMs).toISOString() },
    });
    sent++;
  }
  return { checked: upcoming.length, sent };
}
