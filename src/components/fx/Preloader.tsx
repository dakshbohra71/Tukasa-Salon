"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "tukasa-preloaded";

/*
 * Runs during HTML parsing, before first paint: shows the preloader only on the first visit
 * of a session and never for reduced-motion visitors. A failsafe removes it if JS never runs.
 */
const BOOT = `try{if(!sessionStorage.getItem("${KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.dataset.preload="1";setTimeout(function(){delete h.dataset.preload},4000)}}catch(e){}`;

/** First-visit preloader (≤1.8 s): the lion emblem draws itself in gold, a 0→100 counter, then a wipe. */
export function Preloader() {
  const [count, setCount] = useState(0);
  const svgHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.dataset.preload) return;
    const start = performance.now();
    let raf = 0;
    let strokes: SVGPathElement[] = [];
    let fill: SVGPathElement | null = null;

    // Load the traced emblem and split its compound path into strokes for the drawing effect.
    fetch("/images/brand/tukasa-emblem-mask.svg")
      .then((r) => r.text())
      .then((text) => {
        const host = svgHost.current;
        if (!host) return;
        const doc = new DOMParser().parseFromString(text, "image/svg+xml");
        const src = doc.querySelector("path");
        const viewBox = doc.documentElement.getAttribute("viewBox") ?? "0 0 1818 1734";
        if (!src) return;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", viewBox);
        svg.setAttribute("aria-hidden", "true");
        fill = document.createElementNS(ns, "path");
        fill.setAttribute("d", src.getAttribute("d")!);
        fill.style.stroke = "none";
        svg.appendChild(fill);
        const parts = src.getAttribute("d")!.split(/(?=M)/).filter((p) => p.trim());
        strokes = parts.map((d) => {
          const p = document.createElementNS(ns, "path");
          p.setAttribute("d", d);
          p.setAttribute("pathLength", "1");
          p.style.fill = "none";
          svg.appendChild(p);
          return p;
        });
        host.replaceChildren(svg);
      })
      .catch(() => {});

    const DRAW = 1100;
    const total = 1150;
    const step = (now: number) => {
      const t = now - start;
      const k = Math.min(1, t / total);
      setCount(Math.round(100 * (1 - Math.pow(1 - k, 2))));
      const draw = Math.min(1, t / DRAW);
      const offset = String(1 - (1 - Math.pow(1 - draw, 3)));
      for (const s of strokes) s.style.strokeDashoffset = offset;
      if (fill) fill.style.fillOpacity = String(Math.max(0, Math.min(1, (t - 700) / 400)));
      if (t < total) raf = requestAnimationFrame(step);
      else {
        html.dataset.preload = "out";
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        window.setTimeout(() => delete html.dataset.preload, 720);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="preloader" aria-hidden="true">
        <div ref={svgHost} className="preloader-emblem" />
        <span className="preloader-count">{String(count).padStart(3, "0")}</span>
      </div>
    </>
  );
}
