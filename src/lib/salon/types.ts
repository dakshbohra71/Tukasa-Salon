export type Category = { id: string; label: string };

export type Service = {
  id: string;
  categoryId: string;
  /** Full name used in carts, confirmations and messages. */
  name: string;
  /** Menu section heading, e.g. "Blow dry". */
  group?: string;
  /** Short label shown under its group heading, e.g. "Hair up to neck". */
  label?: string;
  durationMin: number;
  /** INR */
  price: number;
  /** Shown as "from ₹…" when the final price depends on length, product etc. */
  priceFrom?: boolean;
  /** "What's included" text; hidden when empty. */
  included?: string;
  /** Shown on the homepage category cards (max 3 per category). */
  signature?: boolean;
};

export type AddOn = {
  id: string;
  name: string;
  durationMin: number;
  price: number;
  /** Offered with services in these categories. */
  categoryIds: string[];
};

export type Stylist = {
  id: string;
  name: string;
  speciality: string;
  years?: number;
  /** Path under /public, e.g. "/images/team/anita.jpg" */
  photo?: string;
  /** Services this stylist performs. Empty/undefined = all services. */
  serviceIds?: string[];
};

export type DayHours = { open: string; close: string } | null;

export type Rules = {
  slotIntervalMin: number;
  /** Clean-up time after every appointment. */
  bufferMin: number;
  bookingWindowDays: number;
  minNoticeMin: number;
  cancelCutoffMin: number;
  maxActiveBookingsPerPhone: number;
  /** Parallel appointments when no stylists are configured. */
  capacity: number;
  /** Whether customers may pick a specific stylist (salon policy). */
  allowStylistChoice: boolean;
};

/** Everything the booking engine needs. Editable from /admin. */
export type Salon = {
  /** Set true (in /admin) once the salon has confirmed services, prices, hours and rules. */
  verified: boolean;
  /** Prices/menu confirmed by the salon (can be true before booking rules are). Shows the price menu live. */
  pricesVerified?: boolean;
  categories: Category[];
  services: Service[];
  addOns: AddOn[];
  stylists: Stylist[];
  /** 0 = Sunday … 6 = Saturday */
  hours: Record<number, DayHours>;
  /** Holidays / closures, "YYYY-MM-DD". */
  closures: string[];
  rules: Rules;
};
