"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

const COLORS: Record<string, string> = { dark: "#191817", ivory: "#f1eadf", espresso: "#302721", deep: "#0e0d0c" };

/**
 * One fixed backdrop whose colour morphs as each [data-bg] section enters, so the page reads as
 * one continuous film. Sections become transparent only while this is active (not for reduced motion).
 */
export function BackdropMorph() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const el = ref.current!;
    html.dataset.morph = "on";
    const to = (c: string) => gsap.to(el, { backgroundColor: COLORS[c] ?? COLORS.dark, duration: 0.9, ease: "power2.out", overwrite: true });
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-bg]"));
    const triggers = sections.map((sec) =>
      ScrollTrigger.create({
        trigger: sec,
        start: "top 55%",
        end: "bottom 55%",
        // measure after pinned sections have added their scroll distance
        refreshPriority: -10,
        onToggle: (st) => st.isActive && to(sec.dataset.bg!),
      }),
    );
    to(sections[0]?.dataset.bg ?? "dark");
    // pinned sections are created by siblings after mount
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => {
      window.clearTimeout(t);
      triggers.forEach((x) => x.kill());
      delete html.dataset.morph;
    };
  }, []);
  return <div ref={ref} className="backdrop-morph" aria-hidden="true" />;
}
