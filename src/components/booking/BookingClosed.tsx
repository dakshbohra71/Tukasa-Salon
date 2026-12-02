import Link from "next/link";

import { site, telHref, waHref } from "@/lib/salon/content";
import s from "./Booking.module.css";

/** Shown while online booking can't take appointments (no database / details not yet confirmed). */
export function BookingClosed() {
  const { phone, whatsapp } = site.contact;
  return (
    <div className={s.closed}>
      <p className="eyebrow" style={{ color: "var(--color-champagne)" }}>
        Tukasa Salon · Chembur
      </p>
      <h1 className={s.h1} style={{ marginTop: "1rem" }}>
        Online booking <em>opens soon</em>
      </h1>
      <p>
        We&apos;re putting the finishing touches on online booking.
        {phone || whatsapp ? " In the meantime, please reach us directly to book your appointment." : " Please visit us at the salon in Chembur in the meantime."}
      </p>
      <div className={s.actions}>
        {whatsapp && (
          <a href={waHref(whatsapp, site.whatsappMessage)} className="btn-gold" target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-location="booking_closed">
            WhatsApp us
          </a>
        )}
        {phone && (
          <a href={telHref(phone)} className="btn-outline" data-track="call_click" data-track-location="booking_closed">
            Call the salon
          </a>
        )}
        <a href={site.mapsUrl} className="btn-outline" target="_blank" rel="noopener noreferrer">
          Get directions
        </a>
        <Link href="/" className="btn-outline">
          Back to site
        </Link>
      </div>
    </div>
  );
}
