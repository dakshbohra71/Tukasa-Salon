import type { Salon, Stylist } from "@/lib/salon/types";
import { overlaps } from "./store/util";
import { addDays, salonNow, toMin, weekday } from "./time";
import type { Block, Booking } from "./types";

export type Day = { date: string; open: boolean };
export type Slot = { startMin: number; available: boolean };

export function hoursFor(salon: Salon, date: string) {
  if (salon.closures.includes(date)) return null;
  const h = salon.hours[weekday(date)];
  return h ? { open: toMin(h.open), close: toMin(h.close) } : null;
}

export function bookableDays(salon: Salon, now = salonNow()): Day[] {
  return Array.from({ length: salon.rules.bookingWindowDays }, (_, i) => {
    const date = addDays(now.date, i);
    return { date, open: hoursFor(salon, date) !== null };
  });
}

export const isWithinWindow = (salon: Salon, date: string, now = salonNow()) =>
  date >= now.date && date <= addDays(now.date, salon.rules.bookingWindowDays - 1);

/** Stylists able to perform every selected service. */
export function eligibleStylists(salon: Salon, serviceIds: string[]): Stylist[] {
  return salon.stylists.filter((s) => !s.serviceIds?.length || serviceIds.every((id) => s.serviceIds!.includes(id)));
}

type Ctx = {
  salon: Salon;
  date: string;
  durationMin: number;
  serviceIds: string[];
  /** "any" or a stylist id */
  stylist: string;
  bookings: Booking[];
  blocks: Block[];
  now?: ReturnType<typeof salonNow>;
};

/** Which stylists (or null for capacity mode) are free for [start, start+duration). */
export function freeStylistsAt(ctx: Ctx, startMin: number): (string | null)[] {
  const { salon, durationMin, bookings, blocks, date } = ctx;
  const buf = salon.rules.bufferMin;
  const end = startMin + durationMin;
  const active = bookings.filter((b) => b.status === "confirmed" && b.date === date);
  const dayBlocks = blocks.filter((k) => k.date === date);
  if (dayBlocks.some((k) => k.stylistId === null && overlaps(startMin, end, k.startMin, k.endMin))) return [];
  const clash = active.filter((b) => overlaps(startMin, end + buf, b.startMin, b.endMin + buf));

  if (!salon.stylists.length) return clash.length < salon.rules.capacity ? [null] : [];

  const pool = eligibleStylists(salon, ctx.serviceIds).filter((s) => ctx.stylist === "any" || s.id === ctx.stylist);
  return pool
    .filter((s) => !clash.some((b) => b.stylistId === s.id))
    .filter((s) => !dayBlocks.some((k) => k.stylistId === s.id && overlaps(startMin, end, k.startMin, k.endMin)))
    .map((s) => s.id);
}

export function slotsFor(ctx: Ctx): Slot[] {
  const { salon, date, durationMin } = ctx;
  const now = ctx.now ?? salonNow();
  const hours = hoursFor(salon, date);
  if (!hours || !isWithinWindow(salon, date, now) || durationMin <= 0) return [];
  const earliest = date === now.date ? now.min + salon.rules.minNoticeMin : -Infinity;
  const out: Slot[] = [];
  for (let s = hours.open; s + durationMin <= hours.close; s += salon.rules.slotIntervalMin) {
    out.push({ startMin: s, available: s >= earliest && freeStylistsAt(ctx, s).length > 0 });
  }
  return out;
}

/** Nearest available slots to `startMin` on the same day (for "that slot was just taken"). */
export function nearestSlots(ctx: Ctx, startMin: number, count = 4) {
  return slotsFor(ctx)
    .filter((s) => s.available)
    .sort((a, b) => Math.abs(a.startMin - startMin) - Math.abs(b.startMin - startMin))
    .slice(0, count)
    .sort((a, b) => a.startMin - b.startMin)
    .map((s) => s.startMin);
}
