"use client";

/*
 * GA4 + Meta Pixel events. Scripts load only when NEXT_PUBLIC_GA_ID / NEXT_PUBLIC_META_PIXEL_ID
 * are set (see components/site/Analytics.tsx); otherwise track() is a no-op.
 * Events: view_service, begin_booking, select_slot, booking_complete, whatsapp_click, call_click
 */

type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };

const PIXEL_STANDARD: Record<string, string> = { booking_complete: "Schedule", begin_booking: "InitiateCheckout", whatsapp_click: "Contact", call_click: "Contact" };

export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  w.gtag?.("event", event, params);
  if (w.fbq) {
    if (PIXEL_STANDARD[event]) w.fbq("track", PIXEL_STANDARD[event], params);
    w.fbq("trackCustom", event, params);
  }
}
