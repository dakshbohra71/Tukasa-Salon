import { menuServices } from "./menu";
import type { Salon } from "./types";

/*
 * Salon settings defaults (overridden by /admin once saved).
 * - Services & prices: the salon's real menu (menu.ts).
 * - Opening hours, booking rules and service durations are PLACEHOLDERS until the salon
 *   confirms them; while `verified` is false the live site keeps online booking closed and
 *   hides hours and durations. See CONTENT_NEEDED.md.
 */
export const defaultSalon: Salon = {
  // Booking rules, hours and durations still need confirming, so online booking stays closed live.
  verified: false,
  // The salon supplied its menu and prices (services.pdf), so the price menu can go live.
  pricesVerified: true,
  // Categories match the in-salon signage.
  categories: [
    { id: "hair", label: "Hair" },
    { id: "beauty", label: "Beauty" },
    { id: "makeup", label: "Makeup" },
    { id: "nails", label: "Nails" },
  ],
  // Real menu from the salon (services.pdf). Durations inside are estimates — see menu.ts.
  services: menuServices,
  // The menu lists no add-ons.
  addOns: [],
  // Leave empty until the salon supplies its team. With no stylists, "Any available stylist"
  // is used and capacity below limits parallel appointments.
  stylists: [],
  hours: {
    0: { open: "10:00", close: "19:00" },
    1: null,
    2: { open: "10:00", close: "20:00" },
    3: { open: "10:00", close: "20:00" },
    4: { open: "10:00", close: "20:00" },
    5: { open: "10:00", close: "20:00" },
    6: { open: "10:00", close: "20:30" },
  },
  closures: [],
  rules: {
    slotIntervalMin: 15,
    bufferMin: 10,
    bookingWindowDays: 14,
    minNoticeMin: 120,
    cancelCutoffMin: 120,
    maxActiveBookingsPerPhone: 3,
    capacity: 3,
    // Original brief: customers don't choose stylists; staff allocate. Salon to confirm.
    allowStylistChoice: false,
  },
};
