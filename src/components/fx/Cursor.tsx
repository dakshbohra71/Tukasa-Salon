"use client";

import { useEffect, useRef } from "react";

/**
 * Gold dot + ring cursor (desktop with a fine pointer only, never with reduced motion).
 * The ring grows and shows a label over elements with data-cursor="View" | "Play" | "Book".
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ok = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = dot.current!;
    const r = ring.current!;
    if (!ok) {
      d.hidden = true;
      r.hidden = true;
      return;
    }
    const html = document.documentElement;
    html.dataset.cursorOn = "true";
    let x = -100,
      y = -100,
      rx = -100,
      ry = -100,
      raf = 0;

    // last written state, so the DOM (and style) is only touched when it actually changes
    let pLabel: string | undefined = "-";
    let pHover = "";
    let pHidden = "";
    const setHidden = (v: string) => {
      if (v !== pHidden) d.dataset.hidden = r.dataset.hidden = pHidden = v;
    };
    const describe = (t: HTMLElement | null) => {
      const labelled = t?.closest<HTMLElement>("[data-cursor]");
      const interactive = t?.closest("a, button, [role='button'], summary, input, textarea, select, label");
      const text = labelled?.dataset.cursor;
      if (text !== pLabel) {
        pLabel = text;
        if (text) {
          r.dataset.label = text;
          label.current!.textContent = text;
        } else delete r.dataset.label;
      }
      const hover = String(!!interactive && !text);
      if (hover !== pHover) r.dataset.hover = pHover = hover;
      // native text cursor over form fields
      setHidden(String(!!t?.closest("input, textarea, select, iframe")));
    };
    const onMove = (e: PointerEvent) => {
      // touch or pen (e.g. a touchscreen laptop): hide the ring instead of leaving it stranded
      if (e.pointerType !== "mouse") return setHidden("true");
      x = e.clientX;
      y = e.clientY;
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      describe(e.target as HTMLElement | null);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    // content moves under a still cursor while scrolling: re-check what it is over
    let scrollTimer = 0;
    const onScroll = () => {
      if (scrollTimer) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = 0;
        if (x >= 0) describe(document.elementFromPoint(x, y) as HTMLElement | null);
      }, 120);
    };
    const onLeave = () => setHidden("true");
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      // sleep once the ring has caught up; the next pointer move wakes it
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      delete html.dataset.cursorOn;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      window.clearTimeout(scrollTimer);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span ref={label} />
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
