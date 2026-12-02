import type { MetadataRoute } from "next";

import { site } from "@/lib/salon/content";
import { getSalon, showPrices } from "@/lib/salon/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const salon = await getSalon();
  const now = new Date();
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/book`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...(showPrices(salon) && salon.verified ? [{ url: `${site.url}/cancellation-policy`, lastModified: now, priority: 0.3 }] : []),
    { url: `${site.url}/privacy`, lastModified: now, priority: 0.2 },
  ];
}
