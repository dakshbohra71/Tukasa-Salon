"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";

import type { Photo } from "@/content/home";
import { useSmoothScroll } from "@/lib/smooth-scroll";
import s from "./StatementReveal.module.css";

gsap.registerPlugin(ScrollTrigger);

/** One line of the statement: text runs with an optional photo "pill" between them. */
export type StatementLine = (string | { photo: Photo })[];

type Props = {
  lines: StatementLine[];
  /** Plain-text version for screen readers. */
  label: string;
  link: { label: string; href: string };
};

/**
 * Scroll-scrubbed statement between the hero and the services. Lines drift in from alternating
 * sides and lock into a centred block, photo pills open between the words, then a gold rule draws
 * under the last phrase. No pinning. Reduced motion: shown in its final state.
 */
export function StatementReveal({ lines, label, link }: Props) {
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const section = root.current!;
    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
      },
      (ctx) => {
        const drift = ctx.conditions?.desktop ? 16 : 22; // vw
        const rows = gsap.utils.toArray<HTMLElement>("[data-row]", section);
        const pills = gsap.utils.toArray<HTMLElement>("[data-pill]", section);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: "top 88%", end: "center 42%", scrub: 0.4 },
        });
        rows.forEach((row, i) => {
          tl.fromTo(row, { xPercent: 0, x: () => `${(i % 2 ? -1 : 1) * drift}vw`, opacity: 0.12 }, { x: 0, opacity: 1, duration: 1 }, i * 0.12);
        });
        pills.forEach((pill, i) => {
          tl.fromTo(pill, { clipPath: "inset(0% 50% 0% 50% round 999px)" }, { clipPath: "inset(0% 0% 0% 0% round 999px)", duration: 0.6, ease: "power1.out" }, 0.35 + i * 0.12);
          tl.fromTo(pill.querySelector("img"), { scale: 1.6 }, { scale: 1, duration: 0.8 }, 0.35 + i * 0.12);
        });
        tl.fromTo(section.querySelector("[data-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.out" }, 1.05);
        tl.fromTo(section.querySelector("[data-foot]"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3 }, 1.1);
      },
    );
    return () => mm.revert();
  }, []);

  let pillIndex = 0;

  return (
    <section ref={root} data-bg="dark" data-chrome-zone="dark" className={s.section} aria-label="Tukasa Salon at a glance">
      <p className={s.statement} aria-label={label}>
        {lines.map((line, li) => (
          <span key={li} data-row className={s.row} aria-hidden="true">
            {line.map((part, pi) => {
              if (typeof part !== "string") {
                const n = pillIndex++;
                return (
                  <span key={pi} data-pill className={s.pill} style={{ ["--tilt" as string]: n % 2 ? "3deg" : "-3deg" }}>
                    <Image src={part.photo.src} alt="" fill sizes="(min-width: 768px) 18vw, 30vw" quality={80} style={{ objectPosition: part.photo.focus }} />
                  </span>
                );
              }
              const last = li === lines.length - 1 && pi === line.length - 1;
              return last ? (
                <em key={pi} className={s.accent}>
                  {part}
                  <span data-rule className={s.rule} />
                </em>
              ) : (
                <span key={pi}>{part}</span>
              );
            })}
          </span>
        ))}
      </p>

      <div data-foot className={s.foot}>
        <span className={s.mark} aria-hidden="true">
          <svg viewBox="0 0 10 10" width="10" height="10">
            <path d="M5 0 6.2 3.8 10 5 6.2 6.2 5 10 3.8 6.2 0 5 3.8 3.8Z" fill="currentColor" />
          </svg>
          Tukasa Salon
        </span>
        <a
          href={link.href}
          className={s.link}
          data-cta="statement"
          onClick={(e) => {
            if (!link.href.startsWith("#")) return;
            e.preventDefault();
            scrollTo(link.href);
          }}
        >
          {link.label}
          <svg viewBox="0 0 24 10" width="24" height="10" aria-hidden="true">
            <path d="M0 5h22M18 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </a>
      </div>
    </section>
  );
}
