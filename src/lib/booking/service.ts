import { z } from "zod";

import { notifyBooking } from "@/lib/notify";
import { site } from "@/lib/salon/content";
import { bookingAvailability, getSalon } from "@/lib/salon/settings";
import type { Salon } from "@/lib/salon/types";
import {
  cancelCrmBooking,
  createCrmBooking,
  crmConfigured,
  fetchCrmAvailability,
  fetchCrmBookingWithToken,
  fetchCrmNextAvailable,
  rescheduleCrmBooking,
} from "./crm-client";
import { isWithinWindow } from "./availability";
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

export const manageUrl = (ref: string, token: string) =>
  `${site.url}/api/bookings/${encodeURIComponent(ref)}/session?t=${encodeURIComponent(token)}`;

function requireCrmEnabled() {
  if (!crmConfigured()) {
    throw new BookingError("Online booking isn't available right now.", 503, "unavailable");
  }
}

/* ------------------------------------------------------------------ cart */

export function resolveCart(salon: Salon, serviceIds: string[], addOnIds: string[]) {
  const services = serviceIds.map((id) => salon.services.find((s) => s.id === id));
  if (!services.length || services.some((s) => !s)) {
    throw new BookingError("One of the selected services is no longer available.");
  }
  const categoryIds = new Set(services.map((s) => s!.categoryId));
  const addOns = addOnIds.map((id) => salon.addOns.find((a) => a.id === id));
  if (addOns.some((a) => !a || !a.categoryIds.some((c) => categoryIds.has(c)))) {
    throw new BookingError("One of the selected add-ons isn't available with these services.");
  }
  const items: BookingItem[] = [
    ...services.map((s) => ({
      kind: "service" as const,
      id: s!.id,
      name: s!.name,
      durationMin: s!.durationMin,
      price: s!.price,
      priceFrom: s!.priceFrom,
    })),
    ...addOns.map((a) => ({
      kind: "addon" as const,
      id: a!.id,
      name: a!.name,
      durationMin: a!.durationMin,
      price: a!.price,
    })),
  ];
  return {
    items,
    durationMin: items.reduce((n, i) => n + i.durationMin, 0),
    total: items.reduce((n, i) => n + i.price, 0),
    totalFrom: items.some((i) => i.priceFrom),
  };
}

/* ------------------------------------------------------------------ availability */

export async function availability(
  salon: Salon,
  q: { serviceIds: string[]; addOnIds: string[]; stylist: string; date: string },
) {
  requireCrmEnabled();
  const cart = resolveCart(salon, q.serviceIds, q.addOnIds);
  const crmAvail = await fetchCrmAvailability(q);
  return {
    cart: {
      ...cart,
      durationMin: crmAvail.durationMin || cart.durationMin,
      total: typeof crmAvail.total === "number" ? crmAvail.total : cart.total,
      totalFrom: crmAvail.totalFrom ?? cart.totalFrom,
    },
    slots: crmAvail.slots,
  };
}

export async function nextAvailable(
  salon: Salon,
  q: { serviceIds: string[]; addOnIds: string[]; stylist: string; fromDate?: string },
) {
  requireCrmEnabled();
  resolveCart(salon, q.serviceIds, q.addOnIds);
  return fetchCrmNextAvailable(q);
}

/* ------------------------------------------------------------------ create */

export const bookingInput = z.object({
  serviceIds: z.array(z.string().min(1).max(80)).min(1, "Please choose at least one service.").max(8),
  addOnIds: z.array(z.string().min(1).max(80)).max(8).default([]),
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
  requireCrmEnabled();
  const parsed = bookingInput.safeParse(raw);
  if (!parsed.success) {
    throw new BookingError(parsed.error.issues[0]?.message ?? "Invalid booking details.");
  }
  const input = parsed.data;
  const salon = await getSalon();
  checkOpen(salon);

  const phone = normalizePhone(input.phone);
  if (!phone) throw new BookingError("Please enter a valid 10-digit mobile number.");

  if (
    input.stylist !== "any" &&
    (!salon.rules.allowStylistChoice || !salon.stylists.some((s) => s.id === input.stylist))
  ) {
    throw new BookingError("That stylist isn't available for online booking.");
  }

  const now = salonNow();
  if (!isWithinWindow(salon, input.date, now)) {
    throw new BookingError("Please choose a date within the booking window.");
  }

  resolveCart(salon, input.serviceIds, input.addOnIds);

  const result = await createCrmBooking({
    ...input,
    phone,
  });

  if (result.duplicate || !result.token) {
    return { booking: result.booking, token: null as string | null };
  }

  // Optional Resend email only; CRM owns transactional WhatsApp messages & reminders.
  notifyBooking(result.booking, "confirmation", manageUrl(result.ref, result.token)).catch((err) =>
    console.error("Non-blocking website email notify error:", err instanceof Error ? err.message : err),
  );

  return { booking: result.booking, token: result.token };
}

/* ------------------------------------------------------------------ manage */

export async function getBookingWithToken(ref: string, token: string | undefined) {
  if (!token || !crmConfigured()) return null;
  return fetchCrmBookingWithToken(ref, token);
}

export const canChange = (salon: Salon, b: Booking, nowMs = Date.now()) =>
  b.status === "confirmed" &&
  toInstant(b.date, b.startMin).getTime() - nowMs >= salon.rules.cancelCutoffMin * 60_000;

export async function cancelBooking(ref: string, token: string) {
  requireCrmEnabled();
  const existing = await fetchCrmBookingWithToken(ref, token);
  const res = await cancelCrmBooking(ref, token);
  if (existing && existing.status !== "cancelled" && res.status === "cancelled") {
    notifyBooking({ ...existing, status: "cancelled" }, "cancellation").catch((err) =>
      console.error("Non-blocking website email cancel error:", err instanceof Error ? err.message : err),
    );
  }
  return res;
}

export const rescheduleInput = z.object({
  token: z.string().min(10),
  date: z.string().refine(isValidDate),
  startMin: z.number().int().min(0).max(1439),
});

export async function rescheduleBooking(ref: string, raw: unknown) {
  requireCrmEnabled();
  const parsed = rescheduleInput.safeParse(raw);
  if (!parsed.success) throw new BookingError("Invalid request.");
  const { token, date, startMin } = parsed.data;

  const salon = await getSalon();
  checkOpen(salon);

  const existing = await fetchCrmBookingWithToken(ref, token);
  if (!existing) throw new BookingError("Booking not found.", 404, "not_found");
  if (!canChange(salon, existing)) {
    throw new BookingError(
      "This appointment can no longer be changed online. Please contact the salon.",
      409,
      "too_late",
    );
  }

  const moved = await rescheduleCrmBooking(ref, { token, date, startMin, booking: existing });
  notifyBooking(
    { ...existing, date: moved.date, startMin: moved.startMin },
    "reschedule",
    manageUrl(ref, token),
  ).catch((err) =>
    console.error("Non-blocking website email reschedule error:", err instanceof Error ? err.message : err),
  );

  return moved;
}

/* ------------------------------------------------------------------ reminders (delegated to CRM) */

export async function sendDueReminders() {
  return {
    delegatedToCrm: true,
    checked: 0,
    sent: 0,
    message: "Appointment reminders are scheduled and dispatched centrally by Tukasa CRM.",
  };
}
