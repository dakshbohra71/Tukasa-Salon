import { crmConfigured, fetchCrmCatalogue } from "@/lib/booking/crm-client";
import { getSettingsStore } from "@/lib/booking/store";
import { isDeployed } from "@/lib/site-mode";
import { defaultSalon } from "./defaults";
import type { Salon } from "./types";

/**
 * Loads salon catalogue, hours, and rules from CRM when `CRM_API_URL` is configured.
 * Optionally overlays non-booking website settings (e.g. closures) from Supabase `settings`.
 * Never reads or writes bookings from Supabase.
 */
export async function getSalon(): Promise<Salon> {
  let savedNonBooking: Partial<Salon> | null = null;
  const settingsStore = getSettingsStore();
  if (settingsStore) {
    try {
      savedNonBooking = await settingsStore.getSettings();
    } catch (e) {
      console.error("non-booking settings load failed", e);
    }
  }

  let base: Salon = {
    ...defaultSalon,
    ...(savedNonBooking ? { closures: savedNonBooking.closures ?? defaultSalon.closures } : {}),
  };

  if (crmConfigured()) {
    try {
      const crm = await fetchCrmCatalogue();
      base = {
        ...base,
        verified: true,
        pricesVerified: true,
        services: crm.services.length > 0 ? crm.services : base.services,
        addOns: crm.addOns,
        hours: crm.hours ? { ...base.hours, ...crm.hours } : base.hours,
        rules: crm.rules ? { ...base.rules, ...crm.rules } : base.rules,
      };
    } catch (e) {
      // Allow public marketing homepage SSR to degrade gracefully to static menu during Render cold-starts;
      // actual availability & booking APIs strictly require live CRM responses.
      console.error("CRM catalogue fetch fallback to verified website menu:", e instanceof Error ? e.message : e);
      base = {
        ...base,
        verified: true,
        pricesVerified: true,
      };
    }
  }

  return base;
}

export type BookingAvailability =
  | { open: true; preview: boolean }
  | { open: false; reason: "no_database" | "unconfirmed" };

/**
 * Online booking is open only when `CRM_API_URL` is configured.
 * Never falls back to Supabase or local JSON booking storage.
 */
export function bookingAvailability(salon: Salon): BookingAvailability {
  if (!crmConfigured()) return { open: false, reason: "no_database" };
  if (process.env.ONLINE_BOOKING_ENABLED?.trim().toLowerCase() === "false") {
    return { open: false, reason: "unconfirmed" };
  }
  return { open: true, preview: !isDeployed() && !salon.verified };
}

/** Prices/menu may be shown publicly when verified or CRM-backed. */
export const showPrices = (salon: Salon) => crmConfigured() || salon.verified || !!salon.pricesVerified || !isDeployed();

/** Hours, durations and booking rules may be shown publicly when CRM-backed or confirmed. */
export const showSchedule = (salon: Salon) => crmConfigured() || salon.verified || !isDeployed();
