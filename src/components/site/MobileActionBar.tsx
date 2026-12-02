"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import s from "./StickyBookBar.module.css";

type Props = { bookingOpen: boolean; whatsappHref: string | null; telHref: string | null };

/**
 * Mobile bottom bar: [Book appointment] [WhatsApp] [Call] (each only when available).
 * Appears once the hero's buttons scroll away; steps aside while another booking button is on screen.
 */
export function MobileActionBar({ bookingOpen, whatsappHref, telHref }: Props) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-primary-cta]"));
    const visible = new Set<Element>();
    let raf = 0;
    const update = () => {
      raf = 0;
      const pastHero = targets[0] ? targets[0].getBoundingClientRect().bottom < 0 : window.scrollY > 400;
      setShow(pastHero && visible.size === 0);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
        update();
      },
      { threshold: 0.4 },
    );
    targets.forEach((t) => io.observe(t));
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  if (!bookingOpen && !whatsappHref && !telHref) return null;

  return (
    <div className={s.bar} data-show={show} aria-hidden={!show} inert={!show}>
      {bookingOpen && (
        <Link href="/book" className={`btn-gold ${s.btn}`} data-cta="sticky-mobile">
          Book appointment
        </Link>
      )}
      {whatsappHref && (
        <a href={whatsappHref} className={s.icon} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" data-track="whatsapp_click" data-track-location="mobile_bar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3a2.6 2.6 0 0 0-.8 1.9 4.5 4.5 0 0 0 1 2.4 10.3 10.3 0 0 0 4 3.5c1.5.6 2 .7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.6-.3Z" />
          </svg>
        </a>
      )}
      {telHref && !bookingOpen && (
        <a href={telHref} className={`btn-gold ${s.btn}`} data-track="call_click" data-track-location="mobile_bar" aria-label="Book an appointment: call the salon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
          </svg>
          Book appointment
        </a>
      )}
      {telHref && bookingOpen && (
        <a href={telHref} className={s.icon} aria-label="Call the salon" data-track="call_click" data-track-location="mobile_bar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
          </svg>
        </a>
      )}
    </div>
  );
}
