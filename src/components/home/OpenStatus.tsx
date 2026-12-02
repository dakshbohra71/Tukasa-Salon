"use client";

import { useEffect, useState } from "react";

import { formatTime, salonNow, toMin, weekday, addDays } from "@/lib/booking/time";
import type { DayHours } from "@/lib/salon/types";
import s from "./sections.module.css";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmt = (hhmm: string) => formatTime(toMin(hhmm));

/** Opening-hours table with a live "Open now · closes at…" line (salon time, IST). */
export function OpenStatus({ hours, closures }: { hours: Record<number, DayHours>; closures: string[] }) {
  const [now, setNow] = useState<ReturnType<typeof salonNow> | null>(null);
  useEffect(() => {
    const tick = () => setNow(salonNow());
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);

  let status: { open: boolean; text: string } | null = null;
  if (now) {
    const today = closures.includes(now.date) ? null : hours[weekday(now.date)];
    if (today && now.min >= toMin(today.open) && now.min < toMin(today.close)) {
      status = { open: true, text: `Open now · closes at ${fmt(today.close)}` };
    } else {
      for (let i = 0; i < 8; i++) {
        const d = addDays(now.date, i);
        const h = closures.includes(d) ? null : hours[weekday(d)];
        if (!h || (i === 0 && now.min >= toMin(h.open))) continue;
        status = { open: false, text: `Closed now · opens ${i === 0 ? "today" : i === 1 ? "tomorrow" : DAYS[weekday(d)]} at ${fmt(h.open)}` };
        break;
      }
    }
  }
  const todayIdx = now ? weekday(now.date) : -1;

  return (
    <>
      {status && (
        <p className={s.status} aria-live="polite">
          <span className={`${s.dot} ${status.open ? s.dotOpen : ""}`} aria-hidden="true" />
          {status.text}
        </p>
      )}
      <table className={s.hours}>
        <caption className="sr-only">Opening hours</caption>
        <tbody>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <tr key={d} data-today={d === todayIdx}>
              <th scope="row">{DAYS[d]}</th>
              <td>{hours[d] ? `${fmt(hours[d]!.open)} – ${fmt(hours[d]!.close)}` : "Closed"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
