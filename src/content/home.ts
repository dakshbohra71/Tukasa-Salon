import type { StaticImageData } from "next/image";

import heroBanner from "../../public/images/hero-banner.jpg";
import chairsDetail from "../../public/images/interior/chairs-detail.jpg";
import chandelierGallery from "../../public/images/interior/chandelier-gallery.jpg";
import mirrorWallArch from "../../public/images/interior/mirror-wall-arch.jpg";
import mirrorWall from "../../public/images/interior/mirror-wall.jpg";
import sconceDetail from "../../public/images/interior/sconce-detail.jpg";
import stylingFloorRight from "../../public/images/interior/styling-floor-right.jpg";
import beautyPhoto from "../../public/images/services/beauty.jpg";
import hairPhoto from "../../public/images/services/hair.jpg";
import makeupPhoto from "../../public/images/services/makeup.jpg";
import nailsPhoto from "../../public/images/services/nails.jpg";

/*
 * Homepage presentation copy and media. Facts (address, contact, rating…) live in
 * lib/salon/content.ts; services/prices/hours in the salon settings (lib/salon/*).
 * Photographs in /interior are the salon's own; hero-banner.jpg was supplied by the client.
 * /services holds free stock photos (Unsplash License / Pexels License: free commercial use, no attribution required):
 *   hair.jpg — Pexels, https://www.pexels.com/photo/portrait-of-blonde-woman-with-curly-hair-22055572/
 *   beauty.jpg — Anna Keibalo, https://unsplash.com/photos/qybZ2w0CzMw (wall recoloured to the shared greige)
 *   makeup.jpg — Pexels, https://www.pexels.com/photo/elegant-indian-bride-with-traditional-jewelry-30825617/
 *   nails.jpg — Jodene Isakowitz, https://unsplash.com/photos/hvqHtZqNMeI
 *   All four are colour-matched so their backgrounds share one warm greige (about rgb 218 215 203).
 *
 * VIDEO: drop real Tukasa footage into /public/videos/ and fill the `video` fields:
 *   { mp4: "/videos/hero.mp4", webm: "/videos/hero.webm", poster: "/videos/hero-poster.jpg" }
 * Until then each slot shows its photo (with a slow Ken Burns move). See CONTENT_NEEDED.md.
 */

export type Photo = { src: StaticImageData; alt: string; focus?: string };
export type Video = { mp4: string; webm?: string; poster: string };

export const hero = {
  eyebrow: "Unisex salon · Chembur, Mumbai",
  /** Each array is one line; words are revealed one by one. The last line is set in italic. */
  lines: [["Hair,", "beauty,"], ["makeup"], ["and", "nails."]],
  lede: "Unhurried appointments, attentive care and a warm, considered space in the heart of Chembur.",
  image: {
    src: heroBanner,
    alt: "Styling chairs facing a row of arched, gold-framed backlit mirrors",
    focus: "66% 42%",
  } satisfies Photo,
  video: null as Video | null,
};

/** Media for the services showcase (portrait): soft, pale stock photos in one palette (see /services above). */
export const categoryMedia: Record<string, { photo: Photo; video: Video | null }> = {
  hair: { photo: { src: hairPhoto, alt: "Woman with long, glossy caramel waves", focus: "50% 35%" }, video: null },
  beauty: { photo: { src: beautyPhoto, alt: "Client relaxing during a facial massage", focus: "40% 40%" }, video: null },
  makeup: { photo: { src: makeupPhoto, alt: "Indian bride with soft pink bridal makeup", focus: "55% 35%" }, video: null },
  nails: { photo: { src: nailsPhoto, alt: "Soft pink almond manicure against a white linen napkin", focus: "50% 40%" }, video: null },
};

/**
 * Statement between hero and services. Built from real counts (menu size, categories), so it
 * stays true when the menu changes in /admin. The category names roll past before the count lands.
 */
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function statement(serviceCount: number, categories: string[]) {
  const rounded = serviceCount >= 50;
  const count = rounded ? Math.floor(serviceCount / 50) * 50 : serviceCount;
  const suffix = rounded ? "+" : "";
  const specialities = NUMBER_WORDS[categories.length] ?? String(categories.length);
  return {
    label: `${count}${suffix} services, ${specialities} specialities, one address in Chembur.`,
    count,
    suffix,
    specialities,
    categories: categories.map((c) => c.toLowerCase()),
  };
}

export const gallery: Photo[] = [
  { src: mirrorWallArch, alt: "Gold-framed backlit mirrors with teal styling chairs" },
  { src: chandelierGallery, alt: "Crystal chandelier above the reception and the lit Tukasa emblem" },
  { src: chairsDetail, alt: "Teal leather styling chairs on polished marble" },
  { src: stylingFloorRight, alt: "The styling floor and Tukasa Salon product wall" },
  { src: sconceDetail, alt: "Sculpted brass sconce between backlit mirrors" },
  { src: mirrorWall, alt: "Mirror wall and styling stations in warm light" },
];

/** Before/after pairs: only real client work, shared with consent. Hidden while empty. */
export const beforeAfter: { before: Photo; after: Photo; label: string }[] = [];

export const howItWorks = (mode: "online" | "call", whatsapp: boolean) =>
  mode === "call"
    ? [
        { title: "Choose your services", text: "Browse our services and prices to see what you'd like." },
        { title: "Call the salon", text: "Ring us and we'll find a time that suits you." },
        { title: "Come in and relax", text: "No advance payment. Just come in at your time." },
      ]
    : [
  { title: "Choose your services", text: "Pick one or more services. You'll see the duration and price before you book." },
  { title: "Pick a time", text: "Only genuinely free slots are shown, matched to the length of your appointment." },
  {
    title: "Get confirmation",
    text: whatsapp ? "Your booking is confirmed instantly, with details sent on WhatsApp." : "Your booking is confirmed instantly, with a link to manage it.",
  },
];
