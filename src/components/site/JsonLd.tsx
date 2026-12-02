import { site } from "@/lib/salon/content";
import type { Salon } from "@/lib/salon/types";

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * HairSalon LocalBusiness structured data. Only confirmed facts are included.
 * aggregateRating is intentionally omitted: Google's guidelines don't allow a business to mark
 * up ratings sourced from Google/third parties on its own site (the visible badge is fine).
 */
export function JsonLd({ salon, showHours, showPrices }: { salon: Salon; showHours: boolean; showPrices: boolean }) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${site.url}/#salon`,
    name: site.name,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    description: "Unisex salon in Chembur, Mumbai for hair, beauty, makeup and nails.",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: site.mapsUrl,
    ...(site.contact.phone && { telephone: site.contact.phone }),
    ...(site.contact.email && { email: site.contact.email }),
    ...(site.contact.instagram && { sameAs: [`https://instagram.com/${site.contact.instagram}`] }),
  };
  if (showHours && salon.verified) {
    data.openingHoursSpecification = Object.entries(salon.hours)
      .filter(([, h]) => h)
      .map(([d, h]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY[Number(d)], opens: h!.open, closes: h!.close }));
  }
  if (showPrices && (salon.pricesVerified || salon.verified) && salon.services.length) {
    const prices = salon.services.map((x) => x.price);
    data.priceRange = `₹${Math.min(...prices)}–₹${Math.max(...prices)}`;
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
