/*
 * Notifications. Every channel is optional and configured with server-side env vars; when a
 * channel isn't configured it is recorded as "not_configured" — nothing pretends to send.
 *
 * WhatsApp Cloud API (Meta):
 *   WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_LANG (default "en")
 *   Templates (body params: name, services, date, time, booking ref):
 *     WHATSAPP_TEMPLATE_CONFIRMED (booking_confirmed) · WHATSAPP_TEMPLATE_CANCELLED (booking_cancelled)
 *     WHATSAPP_TEMPLATE_RESCHEDULED (booking_rescheduled) · WHATSAPP_TEMPLATE_REMINDER (booking_reminder)
 *     WHATSAPP_TEMPLATE_SALON (salon_new_booking) — sent to SALON_WHATSAPP_NUMBER
 * Email (Resend): RESEND_API_KEY, EMAIL_FROM, SALON_NOTIFY_EMAIL
 */

import { formatDate, formatTime } from "@/lib/booking/time";
import type { Booking, NotificationLog, NotifyStatus, NotifyType } from "@/lib/booking/types";
import { site } from "@/lib/salon/content";

const GRAPH = "https://graph.facebook.com/v21.0";

const templates: Record<NotifyType, string> = {
  confirmation: process.env.WHATSAPP_TEMPLATE_CONFIRMED ?? "booking_confirmed",
  cancellation: process.env.WHATSAPP_TEMPLATE_CANCELLED ?? "booking_cancelled",
  reschedule: process.env.WHATSAPP_TEMPLATE_RESCHEDULED ?? "booking_rescheduled",
  reminder_24h: process.env.WHATSAPP_TEMPLATE_REMINDER ?? "booking_reminder",
  reminder_2h: process.env.WHATSAPP_TEMPLATE_REMINDER ?? "booking_reminder",
  new_booking: process.env.WHATSAPP_TEMPLATE_SALON ?? "salon_new_booking",
};

const subjects: Record<NotifyType, string> = {
  confirmation: "Your appointment is confirmed",
  cancellation: "Your appointment has been cancelled",
  reschedule: "Your appointment has been rescheduled",
  reminder_24h: "Reminder: your appointment is tomorrow",
  reminder_2h: "Reminder: see you soon",
  new_booking: "New booking",
};

export const whatsappReady = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

async function sendWhatsApp(to: string, type: NotifyType, params: string[]): Promise<NotifyStatus> {
  if (!whatsappReady()) return "not_configured";
  try {
    const res = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace(/\D/g, ""),
        type: "template",
        template: {
          name: templates[type],
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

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

const params = (b: Booking) => [b.name, b.items.map((i) => i.name).join(", "), formatDate(b.date), formatTime(b.startMin), b.ref];

/** Sends the customer (and, for changes, the salon) every configured notification. */
export async function notifyBooking(b: Booking, type: Exclude<NotifyType, "new_booking">, manageUrl?: string): Promise<NotificationLog[]> {
  const at = () => new Date().toISOString();
  const logs: NotificationLog[] = [];
  const jobs: Promise<void>[] = [];

  if (b.whatsappOptIn) {
    jobs.push(sendWhatsApp(b.phone, type, params(b)).then((status) => void logs.push({ channel: "whatsapp", to: "customer", type, status, at: at() })));
  }
  if (b.email) {
    jobs.push(
      sendEmail(b.email, `${subjects[type]} · Tukasa Salon`, emailHtml(b, subjects[type], manageUrl)).then(
        (status) => void logs.push({ channel: "email", to: "customer", type, status, at: at() }),
      ),
    );
  }
  if (type === "confirmation" || type === "cancellation" || type === "reschedule") {
    const label = type === "confirmation" ? "New booking" : type === "cancellation" ? "Booking cancelled" : "Booking rescheduled";
    if (process.env.SALON_WHATSAPP_NUMBER) {
      jobs.push(
        sendWhatsApp(process.env.SALON_WHATSAPP_NUMBER, "new_booking", [...params(b), label]).then(
          (status) => void logs.push({ channel: "whatsapp", to: "salon", type: "new_booking", status, at: at() }),
        ),
      );
    }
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
