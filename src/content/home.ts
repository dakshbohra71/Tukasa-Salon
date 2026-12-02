import type { StaticImageData } from "next/image";

import heroBanner from "../../public/images/hero-banner.jpg";
import chairsDetail from "../../public/images/interior/chairs-detail.jpg";
import chandelierGallery from "../../public/images/interior/chandelier-gallery.jpg";
import mirrorWallArch from "../../public/images/interior/mirror-wall-arch.jpg";
import mirrorWall from "../../public/images/interior/mirror-wall.jpg";
import sconceDetail from "../../public/images/interior/sconce-detail.jpg";
import stylingFloorRight from "../../public/images/interior/styling-floor-right.jpg";

/*
 * Homepage presentation copy and media. Facts (address, contact, rating…) live in
 * lib/salon/content.ts; services/prices/hours in the salon settings (lib/salon/*).
 * Photographs in /interior are the salon's own; hero-banner.jpg was supplied by the client.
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

/** Media for the services showcase (portrait). Real salon interiors until category footage exists. */
export const categoryMedia: Record<string, { photo: Photo; video: Video | null }> = {
  hair: { photo: { src: stylingFloorRight, alt: "Styling chairs on the Tukasa Salon hair floor", focus: "50% 60%" }, video: null },
  beauty: { photo: { src: chandelierGallery, alt: "Crystal chandelier and the lit Tukasa emblem", focus: "58% 30%" }, video: null },
  makeup: { photo: { src: sconceDetail, alt: "Backlit makeup mirror and brass sconce at Tukasa Salon", focus: "50% 40%" }, video: null },
  nails: { photo: { src: chairsDetail, alt: "Teal leather chairs and marble floor at Tukasa Salon", focus: "60% 50%" }, video: null },
};

/**
 * Statement between hero and services. Built from real counts (menu size, number of categories),
 * so it stays true when the menu changes in /admin.
 */
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function statement(serviceCount: number, categoryCount: number) {
  const treatments = serviceCount >= 50 ? `${Math.floor(serviceCount / 50) * 50}+` : String(serviceCount);
  const specialities = NUMBER_WORDS[categoryCount] ?? String(categoryCount);
  const pill = (src: StaticImageData, focus: string) => ({ photo: { src, alt: "", focus } });
  return {
    label: `${treatments} treatments, ${specialities} specialities, one address in Chembur.`,
    lines: [
      [`${treatments} treatments,`, pill(chandelierGallery, "55% 35%")],
      [pill(stylingFloorRight, "50% 55%"), `${specialities} specialities,`],
      ["one address", pill(sconceDetail, "50% 40%")],
      ["in Chembur."],
    ],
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
