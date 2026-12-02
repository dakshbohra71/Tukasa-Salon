import { site } from "@/lib/salon/content";
import { toInstant } from "./time";
import type { Booking } from "./types";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function details(b: Booking) {
  return {
    title: `Tukasa Salon: ${b.items.map((i) => i.name).join(", ")}`,
    start: toInstant(b.date, b.startMin),
    end: toInstant(b.date, b.endMin),
    location: `Tukasa Salon, ${site.address.lines.join(", ")}`,
    description: `Booking reference ${b.ref}. No advance payment needed.`,
  };
}

export function googleCalendarUrl(b: Booking) {
  const d = details(b);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: d.title,
    dates: `${stamp(d.start)}/${stamp(d.end)}`,
    location: d.location,
    details: d.description,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function icsFile(b: Booking) {
  const d = details(b);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tukasa Salon//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.ref}@tukasa-salon`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(d.start)}`,
    `DTEND:${stamp(d.end)}`,
    `SUMMARY:${icsEscape(d.title)}`,
    `LOCATION:${icsEscape(d.location)}`,
    `DESCRIPTION:${icsEscape(d.description)}`,
    `GEO:${site.geo.lat};${site.geo.lng}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Tukasa Salon appointment",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
