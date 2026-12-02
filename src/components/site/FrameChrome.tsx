"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

import { LogoLockup } from "@/components/brand/Logo";
import { useSmoothScroll } from "@/lib/smooth-scroll";
import s from "./FrameChrome.module.css";

export type NavLink = { label: string; href: string };

export function FrameChrome({ links, bookingOpen, callHref = null }: { links: NavLink[]; bookingOpen: boolean; callHref?: string | null }) {
  const [open, setOpen] = useState(false);
  const markerRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { scrollTo, lenis } = useSmoothScroll();

  // Scroll progress + which kind of section (light/dark) sits under the bar
  useEffect(() => {
    const html = document.documentElement;
    const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-chrome-zone]"));
    let lastY = window.scrollY;
    let raf = 0;
    // last written values: the DOM is only touched when something changes (avoids page-wide style recalcs)
    let scrolled = "";
    let hidden = "";
    let chrome = "";
    let markerY = -1;
    const update = () => {
      raf = 0;
      // ---- reads (layout is clean here) ----
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      const rail = railRef.current;
      const marker = markerRef.current;
      const travel = rail && marker ? rail.clientHeight - marker.clientHeight : 0;
      const zone = zones.find((z) => {
        const r = z.getBoundingClientRect();
        return r.top <= 48 && r.bottom > 48;
      });
      // ---- writes ----
      const root = rootRef.current;
      if (root) {
        const sc = String(y > vh * 0.6);
        if (sc !== scrolled) root.dataset.scrolled = scrolled = sc;
        // hide while scrolling down, show on any scroll up
        if (Math.abs(y - lastY) > 6) {
          const h = String(y > lastY && y > vh * 0.8);
          if (h !== hidden) root.dataset.hidden = hidden = h;
        }
      }
      lastY = y;
      const my = Math.round((max > 0 ? y / max : 0) * travel);
      if (marker && my !== markerY) marker.style.transform = `translateY(${(markerY = my)}px)`;
      const c = zone?.dataset.chromeZone ?? "dark";
      if (c !== chrome) html.dataset.chrome = chrome = c;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      delete html.dataset.chrome;
    };
  }, []);

  // Menu: pause smooth scroll, close on Escape
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, lenis]);

  const go = (href: string) => (e: MouseEvent) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollTo(href));
  };

  return (
    <div ref={rootRef} className={s.root} data-open={open}>
      <div className={s.frame} aria-hidden="true" />
      <div className={s.scrim} aria-hidden="true" />

      <header className={s.bar}>
        <a href="#top" className={s.brand} onClick={go("#top")} aria-label="Tukasa Salon, back to top">
          <LogoLockup emblemSize={30} wordmarkHeight={10} emblemTone="var(--chrome-emblem)" wordmarkTone="var(--chrome-fg)" />
        </a>
        <div className={s.right}>
          <nav aria-label="Primary">
            <ul className={s.links}>
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className={s.link} onClick={go(l.href)}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {bookingOpen && (
            <Link href="/book" className={s.book} data-cta="header">
              Book appointment
            </Link>
          )}
          {!bookingOpen && callHref && (
            <a href={callHref} className={s.book} data-cta="header-call" data-track="call_click" data-track-location="header">
              Book appointment
            </a>
          )}
          <button type="button" className={s.tab} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </header>

      <div className={s.rail} ref={railRef} aria-hidden="true">
        <span className={s.marker} ref={markerRef} />
      </div>

      <div id="site-menu" className={s.menu} data-open={open} aria-hidden={!open} inert={!open}>
        <ul className={s.menuList}>
          {[{ label: "Home", href: "#top" }, ...links].map((l, i) => (
            <li key={l.href} className={s.menuItem}>
              <a href={l.href} className={s.menuLink} style={{ "--i": i } as CSSProperties} onClick={go(l.href)}>
                <span className={s.menuIndex}>{String(i + 1).padStart(2, "0")}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={s.menuFoot}>
          <span className="eyebrow text-taupe">Chembur · Mumbai</span>
          {bookingOpen && (
            <Link href="/book" className="btn-gold" data-cta="menu">
              Book appointment
            </Link>
          )}
          {!bookingOpen && callHref && (
            <a href={callHref} className="btn-gold" data-cta="menu-call" data-track="call_click" data-track-location="menu">
              Book appointment · call
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
