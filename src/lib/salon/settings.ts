import { getStore } from "@/lib/booking/store";
import { isDeployed } from "@/lib/site-mode";
import { defaultSalon } from "./defaults";
import type { Salon } from "./types";

/** Saved settings (from /admin) layered over the defaults. */
export async function getSalon(): Promise<Salon> {
  const store = getStore();
  let saved: Partial<Salon> | null = null;
  try {
    saved = store ? await store.getSettings() : null;
  } catch (e) {
    console.error("settings load failed", e);
  }
  if (!saved) return defaultSalon;
  return {
    ...defaultSalon,
    ...saved,
    hours: { ...defaultSalon.hours, ...(saved.hours ?? {}) },
    rules: { ...defaultSalon.rules, ...(saved.rules ?? {}) },
  };
}

export type BookingAvailability =
  | { open: true; preview: boolean }
  | { open: false; reason: "no_database" | "unconfirmed" };

/**
 * Online booking is open when there is a persistent store and — on the live site — the salon
 * has confirmed its details. Locally it is always open (preview: true while unconfirmed).
 */
export function bookingAvailability(salon: Salon): BookingAvailability {
  if (!getStore()) return { open: false, reason: "no_database" };
  if (isDeployed() && !salon.verified) return { open: false, reason: "unconfirmed" };
  return { open: true, preview: !salon.verified };
}

/** Prices/menu may be shown publicly only once confirmed (always locally, for testing). */
export const showPrices = (salon: Salon) => salon.verified || !!salon.pricesVerified || !isDeployed();

/** Hours, durations and booking rules may be shown publicly only once the salon confirms them. */
export const showSchedule = (salon: Salon) => salon.verified || !isDeployed();
