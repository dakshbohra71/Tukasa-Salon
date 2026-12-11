/*
 * Notifications.
 * Transactional WhatsApp confirmations and reminders are owned exclusively by Tukasa CRM.
 * Website-side direct Meta WhatsApp dispatch is disabled to prevent duplicate or live sends.
 * Optional customer/salon email notifications via Resend remain supported if configured.
 */

import { formatDate, formatTime } from "@/lib/booking/time";
import type { Booking, NotificationLog, NotifyStatus, NotifyType } from "@/lib/booking/types";
import { site } from "@/lib/salon/content";

const subjects: Record<NotifyType, string> = {
  confirmation: "Your appointment is confirmed",
  cancellation: "Your appointment has been cancelled",
  reschedule: "Your appointment has been rescheduled",
  reminder_24h: "Reminder: your appointment is tomorrow",
  reminder_2h: "Reminder: see you soon",
  new_booking: "New booking",
};

/** WhatsApp confirmations/reminders are owned centrally by CRM. */
export const whatsappReady = () => true;
const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

async function sendEmail(to: string, subject: string, html: string): Promise<NotifyStatus> {
  if (!emailReady()) return "not_configured";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function emailHtml(b: Booking, heading: string, manageUrl?: string) {
  const rows = [
    ["Booking reference", b.ref],
    ["Services", b.items.map((i) => i.name).join(", ")],
    ["Date", formatDate(b.date)],
    ["Time", formatTime(b.startMin)],
    ["Address", site.address.lines.join(", ")],
  ];
  return `<div style="font-family:Arial,sans-serif;color:#191817;max-width:560px">
<h2 style="font-weight:normal">${esc(heading)}</h2>
<table style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:6px 0;color:#7a6f63">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`)
    .join("")}</table>
${manageUrl ? `<p><a href="${esc(manageUrl)}">View, reschedule or cancel your appointment</a></p>` : ""}
<p><a href="${esc(site.mapsUrl)}">Get directions</a></p>
<p style="color:#7a6f63">No advance payment needed. You pay at the salon.</p></div>`;
}

/** Sends optional Resend email notifications only (CRM owns WhatsApp delivery). */
export async function notifyBooking(b: Booking, type: Exclude<NotifyType, "new_booking">, manageUrl?: string): Promise<NotificationLog[]> {
  const at = () => new Date().toISOString();
  const logs: NotificationLog[] = [];
  const jobs: Promise<void>[] = [];

  if (b.email) {
    jobs.push(
      sendEmail(b.email, `${subjects[type]} · Tukasa Salon`, emailHtml(b, subjects[type], manageUrl)).then(
        (status) => void logs.push({ channel: "email", to: "customer", type, status, at: at() }),
      ),
    );
  }
  if (type === "confirmation" || type === "cancellation" || type === "reschedule") {
    const label = type === "confirmation" ? "New booking" : type === "cancellation" ? "Booking cancelled" : "Booking rescheduled";
    if (process.env.SALON_NOTIFY_EMAIL) {
      const html = emailHtml(b, `${label}: ${b.name} (${b.phone})`) + (b.notes ? `<p>Notes: ${esc(b.notes)}</p>` : "");
      jobs.push(
        sendEmail(process.env.SALON_NOTIFY_EMAIL, `${label} · ${b.ref}`, html).then(
          (status) => void logs.push({ channel: "email", to: "salon", type: "new_booking", status, at: at() }),
        ),
      );
    }
  }
  await Promise.all(jobs);
  return logs;
}
