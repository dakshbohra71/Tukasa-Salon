/*
 * Public site content. Only facts that are known to be real are filled in.
 * Anything null or empty is simply not rendered (no placeholders on the live site).
 * Every gap is listed in CONTENT_NEEDED.md.
 */

export type Review = { author: string; rating: number; text: string; service?: string; date?: string };
export type Offer = { title: string; detail: string; href?: string };
export type Faq = { q: string; a: string };

export const site = {
  name: "Tukasa Salon",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://tukasa-salon-two.vercel.app",
  area: "Chembur, Mumbai",

  /** From the salon's Google Maps listing. */
  address: {
    lines: [
      "Shop no. 3, Wing D, Hubtown Seasons",
      "Opp. Jain Mandir, near Chembur Monorail Station",
      "Postal Colony, Chembur, Mumbai 400071",
    ],
    street: "Shop no. 3, Wing D, Hubtown Seasons, opp. Jain Mandir, near Chembur Monorail Station, Postal Colony",
    locality: "Chembur, Mumbai",
    region: "Maharashtra",
    postalCode: "400071",
    country: "IN",
  },
  geo: { lat: 19.0590841, lng: 72.8958994 },
  mapsUrl:
    "https://www.google.com/maps/place/Tukasa+Salon/@19.0590892,72.8933245,17z/data=!3m1!4b1!4m6!3m5!1s0x3be7c94d4821866f:0x5557570582bbdd5a!8m2!3d19.0590841!4d72.8958994!16s%2Fg%2F11xdt1wgr3",

  /** Contact channels — null hides the button/link. Supply real values (CONTENT_NEEDED.md). */
  contact: {
    /** From the salon's menu (services.pdf). */
    phone: "+91 91361 12072" as string | null,
    phones: ["+91 91361 12072", "+91 81082 71379"],
    whatsapp: "918108271379" as string | null, // confirmed by the client 2026-12-03 (+91 81082 71379)
    email: null as string | null,
    instagram: null as string | null, // handle without @
  },
  whatsappMessage: "Hi Tukasa, I'd like to book an appointment.",

  /**
   * Google rating as shown on the listing (checked 18 Nov 2026). Replaced automatically by live
   * data when GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID are set.
   */
  rating: { value: 4.9, count: 297, asOf: "18 Nov 2026" },

  /** Real Google review quotes only (or fetched live via the Places API). */
  reviews: [] as Review[],
  /** Salon-confirmed offers only. */
  offers: [] as Offer[],

  /** Brand story — from the brand guidelines. */
  story: {
    meaning: ["Strength", "Confidence", "Individuality", "Leadership"],
    body: "The lion at the heart of our emblem stands for strength, confidence, individuality and leadership: the qualities we hope you carry out of the salon.",
    forEveryone: "Tukasa is for everyone. Every gender, every age, every kind of style.",
  },

  /** Only questions with confirmed answers. Unanswered ones live in CONTENT_NEEDED.md. */
  faq: [
    { q: "Do I need to pay in advance?", a: "No. Booking online is free, and you pay at the salon after your appointment." },
    { q: "Who is Tukasa Salon for?", a: "Everyone. We welcome all genders and age groups for hair, beauty, makeup and nails." },
    { q: "Where exactly are you?", a: "Shop no. 3, Wing D, Hubtown Seasons, opposite Jain Mandir, near Chembur Monorail Station, Postal Colony, Chembur, Mumbai 400071." },
  ] as Faq[],

  /** Rule-dependent FAQ, shown only once booking rules are confirmed (salon.verified). */
  verifiedFaq: (cancelHours: number): Faq[] => [
    {
      q: "Can I cancel or reschedule?",
      a: `Yes. Use the link on your confirmation to cancel or reschedule online, free of charge, up to ${cancelHours} hour${cancelHours === 1 ? "" : "s"} before your appointment.`,
    },
  ],

  /** Legal pages that need the salon's own wording stay unlinked until supplied. */
  termsAvailable: false,
};

export const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
export const waHref = (n: string, text: string) => `https://wa.me/${n.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
