import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BookingShell } from "@/components/booking/BookingShell";
import { CancelBooking } from "@/components/booking/CancelBooking";
import { ConfirmMark } from "@/components/booking/ConfirmMark";
import s from "@/components/booking/Confirmation.module.css";
import { TrackOnMount } from "@/components/booking/TrackOnMount";
import { googleCalendarUrl } from "@/lib/booking/calendar";
import { getBookingManageToken } from "@/lib/booking/manage-cookie";
import { canChange, getBookingWithToken } from "@/lib/booking/service";
import { formatDate, formatDuration, formatPrice, formatTime } from "@/lib/booking/time";
import { site } from "@/lib/salon/content";
import { getSalon } from "@/lib/salon/settings";

export const metadata: Metadata = { title: "Your appointment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string; new?: string; updated?: string }> };

export default async function ConfirmationPage({ params, searchParams }: Props) {
  const { ref } = await params;
  const { t, new: isNew, updated } = await searchParams;
  if (t) {
    redirect(`/api/bookings/${encodeURIComponent(ref)}/session?t=${encodeURIComponent(t)}`);
  }
  const token = await getBookingManageToken(ref);
  const salonPromise = getSalon();
  let booking = null;
  let temporarilyUnavailable = false;
  try {
    booking = await getBookingWithToken(ref, token);
  } catch {
    temporarilyUnavailable = true;
  }
  const salon = await salonPromise;

  if (temporarilyUnavailable) {
    return (
      <BookingShell>
        <div className={s.wrap}>
          <p className={`eyebrow ${s.eyebrow}`}>Appointment</p>
          <h1 className={s.h1}>Booking system is waking up</h1>
          <p className={s.lead}>We couldn&apos;t reach the salon booking server just yet. Please refresh this page in a few seconds.</p>
          <div className={s.actions}>
            <Link href={`/book/confirmation/${encodeURIComponent(ref)}`} className="btn-gold">
              Try again
            </Link>
          </div>
        </div>
      </BookingShell>
    );
  }

  if (!booking || !token) {
    return (
      <BookingShell>
        <div className={s.wrap}>
          <p className={`eyebrow ${s.eyebrow}`}>Appointment</p>
          <h1 className={s.h1}>We couldn&apos;t find that booking</h1>
          <p className={s.lead}>The link may be incomplete. Please use the full link from your confirmation, or contact the salon with your booking ID.</p>
          <div className={s.actions}>
            <Link href="/book" className="btn-gold">
              Book appointment
            </Link>
          </div>
        </div>
      </BookingShell>
    );
  }

  const cancelled = booking.status === "cancelled";
  const changeable = canChange(salon, booking);
  const cutoff = Math.round(salon.rules.cancelCutoffMin / 60);
  const wa = [...booking.notifications].reverse().find((n) => n.channel === "whatsapp" && n.to === "customer");
  const mail = [...booking.notifications].reverse().find((n) => n.channel === "email" && n.to === "customer");
  const sentTo = [wa?.status === "sent" && "WhatsApp", mail?.status === "sent" && "email"].filter(Boolean).join(" and ");
  const icsHref = `/api/bookings/${booking.ref}/ics`;

  return (
    <BookingShell>
      {isNew && <TrackOnMount event="booking_complete" params={{ value: booking.total, currency: "INR", items: booking.items.length }} />}
      <div className={s.wrap}>
        {cancelled ? (
          <div className={`${s.mark} ${s.markCancelled}`} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </div>
        ) : (
          <ConfirmMark burst={Boolean(isNew)} />
        )}
        <p className={`eyebrow ${s.eyebrow}`}>{cancelled ? "Appointment cancelled" : updated ? "Appointment rescheduled" : "Appointment confirmed"}</p>
        <h1 className={s.h1}>{cancelled ? "Your appointment is cancelled" : `See you soon, ${booking.name.split(" ")[0]}`}</h1>
        <p className={s.lead}>
          {cancelled
            ? "The time has been released. We hope to welcome you another time."
            : `${formatDate(booking.date)} at ${formatTime(booking.startMin)} · ${formatDuration(booking.durationMin)}`}
        </p>

        <div className={s.ref}>
          <span className={s.refLabel}>Booking ID</span>
          <span className={s.refValue}>{booking.ref}</span>
        </div>

        <dl className={s.list}>
          {booking.items.map((i) => (
            <div key={i.id} className={s.row}>
              <dt>{i.name}</dt>
              <dd>
                {i.priceFrom ? "from " : ""}
                {formatPrice(i.price)}
              </dd>
            </div>
          ))}
          <div className={s.row}>
            <dt>Total · pay at the salon</dt>
            <dd>
              <strong>
                {booking.totalFrom ? "from " : ""}
                {formatPrice(booking.total)}
              </strong>
            </dd>
          </div>
          <div className={s.row}>
            <dt>Where</dt>
            <dd>
              {site.address.lines.map((l) => (
                <span key={l} style={{ display: "block" }}>
                  {l}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        {!cancelled && (
          <p className={s.note}>
            {sentTo
              ? `We've sent your confirmation by ${sentTo}.`
              : "Keep this page's link: it's how you view, reschedule or cancel your appointment."}
          </p>
        )}

        {!cancelled && (
          <div className={s.actions}>
            <a href={googleCalendarUrl(booking)} className="btn-outline" target="_blank" rel="noopener noreferrer">
              Add to Google Calendar
            </a>
            <a href={icsHref} className="btn-outline">
              Download .ics
            </a>
            <a href={site.mapsUrl} className="btn-outline" target="_blank" rel="noopener noreferrer">
              Get directions
            </a>
          </div>
        )}

        {!cancelled && changeable && (
          <div className={s.actions}>
            <Link href={`/book?reschedule=${encodeURIComponent(booking.ref)}`} className="btn-gold">
              Reschedule
            </Link>
            <CancelBooking refCode={booking.ref} />
          </div>
        )}
        {cancelled && (
          <div className={s.actions}>
            <Link href="/book" className="btn-gold">
              Book again
            </Link>
          </div>
        )}

        <p className={s.small}>
          {changeable || cancelled
            ? `Free cancellation or rescheduling online up to ${cutoff} hour${cutoff === 1 ? "" : "s"} before your appointment.`
            : "Online changes have closed for this appointment. Please contact the salon."}{" "}
          <Link href="/cancellation-policy">Cancellation policy</Link>
        </p>
      </div>
    </BookingShell>
  );
}
