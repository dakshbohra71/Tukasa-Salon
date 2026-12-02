import { site, type Review } from "@/lib/salon/content";

export type Rating = { value: number; count: number; reviews: Review[]; live: boolean };

/**
 * Google rating + reviews. With GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID set, live data from the
 * Places API (refreshed daily). Otherwise the figures recorded from the listing in content.ts.
 */
export async function getRating(): Promise<Rating> {
  const fallback: Rating = { value: site.rating.value, count: site.rating.count, reviews: site.reviews, live: false };
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const id = process.env.GOOGLE_PLACE_ID;
  if (!key || !id) return fallback;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return fallback;
    const d = (await res.json()) as {
      rating?: number;
      userRatingCount?: number;
      reviews?: { rating: number; text?: { text: string }; authorAttribution?: { displayName: string }; relativePublishTimeDescription?: string }[];
    };
    return {
      value: d.rating ?? fallback.value,
      count: d.userRatingCount ?? fallback.count,
      reviews: (d.reviews ?? [])
        .filter((r) => r.text?.text && r.rating >= 4)
        .map((r) => ({ author: r.authorAttribution?.displayName ?? "Google user", rating: r.rating, text: r.text!.text, date: r.relativePublishTimeDescription })),
      live: true,
    };
  } catch {
    return fallback;
  }
}
