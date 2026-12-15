"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useEffect, useRef } from "react";

import { useSmoothScroll } from "@/lib/smooth-scroll";
import s from "./StatementReveal.module.css";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  /** Plain-text version for screen readers. */
  label: string;
  /** e.g. 200 */
  count: number;
  /** "+" when the count is rounded down */
  suffix: string;
  /** the number of categories as a word, e.g. "four" */
  specialities: string;
  /** category names that roll past before the number lands, e.g. ["hair", "beauty", …] */
  categories: string[];
  link: { label: string; href: string };
};

const STAR = "M5 0 6.2 3.8 10 5 6.2 6.2 5 10 3.8 6.2 0 5 3.8 3.8Z";

/** One word behind a mask, so it can rise into view. */
function Word({ children }: { children: ReactNode }) {
  return (
    <span className={s.mask}>
      <span data-word className={s.word}>
        {children}
      </span>
    </span>
  );
}

/**
 * Scroll-scrubbed statement between the hero and the services. Words rise into place line by line,
 * the service count ticks up, the number of specialities rolls like a slot machine through the
 * category names before it lands, then a gold rule draws under "in Chembur." and a small star
 * twinkles beside it. No pinning. Reduced motion: shown in its final state.
 */
export function StatementReveal({ label, count, suffix, specialities, categories, link }: Props) {
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useSmoothScroll();
  // the slot shows the final word first (the no-JS / reduced-motion state), then rolls through the
  // categories and lands on a second copy of it
  const slotWords = [specialities, ...categories, specialities];

  useEffect(() => {
    const section = root.current!;
    const slot = section.querySelector<HTMLElement>("[data-slot]")!;
    const track = slot.firstElementChild as HTMLElement;
    const items = Array.from(track.children) as HTMLElement[];
    const counter = section.querySelector<HTMLElement>("[data-count]")!;
    const finalText = `${count}${suffix}`;
    // widths are kept in em, not px, so they follow the font size when the viewport changes
    // (rotation, resize, the phone vs desktop type scale)
    const toEm = (el: HTMLElement, px: number) => `${px / parseFloat(getComputedStyle(el).fontSize)}em`;

    const build = () => {
      counter.textContent = finalText;
      counter.style.width = "";
      counter.style.width = toEm(counter, counter.offsetWidth); // the row does not shift while the digits change
      const widths = items.map((el) => toEm(slot, el.offsetWidth));
      slot.style.width = widths[0];

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: "top 85%", end: "center 40%", scrub: 0.5 },
        });

        gsap.utils.toArray<HTMLElement>("[data-row]", section).forEach((row, i) => {
          tl.fromTo(
            row.querySelectorAll("[data-word]"),
            { yPercent: 115, rotate: 7 },
            { yPercent: 0, rotate: 0, duration: 0.4, stagger: 0.07, ease: "power2.out" },
            i * 0.16,
          );
        });

        const n = { v: 0 };
        tl.fromTo(
          n,
          { v: 0 },
          { v: count, duration: 0.85, ease: "power1.out", onUpdate: () => void (counter.textContent = `${Math.round(n.v)}${suffix}`) },
          0.05,
        );

        // slot: step from the first category to the final word, resizing to each word as it goes
        const steps = items.length - 1;
        tl.set(track, { yPercent: (-100 / items.length) * 1 }, 0);
        tl.set(slot, { width: widths[1] }, 0);
        for (let k = 2; k <= steps; k++) {
          const at = 0.3 + (k - 2) * 0.17;
          tl.to(track, { yPercent: (-100 / items.length) * k, duration: 0.15, ease: "power3.inOut" }, at);
          tl.to(slot, { width: widths[k], duration: 0.15, ease: "power3.inOut" }, at);
        }

        tl.fromTo(section.querySelector("[data-rule]"), { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power2.out" }, 1.0);
        tl.fromTo(section.querySelector("[data-star]"), { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 0.25, ease: "back.out(2.5)" }, 1.1);
        tl.fromTo(section.querySelector("[data-foot]"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3 }, 1.15);

        return () => {
          counter.textContent = finalText;
          slot.style.width = widths[0];
        };
      });
      return mm;
    };

    let mm = build();
    let alive = true;
    // first measured with the fallback font: measure again once the display font has loaded
    if (document.fonts.status !== "loaded") {
      void document.fonts.ready.then(() => {
        if (!alive) return;
        mm.revert();
        mm = build();
        ScrollTrigger.refresh();
      });
    }
    return () => {
      alive = false;
      mm.revert();
    };
  }, [count, suffix]);

  return (
    <section ref={root} data-bg="dark" data-chrome-zone="dark" className={s.section} aria-label="Tukasa Salon at a glance">
      <p className={s.statement} aria-label={label}>
        <span data-row className={s.row} aria-hidden="true">
          <Word>
            <span data-count className={s.count}>
              {count}
              {suffix}
            </span>
          </Word>{" "}
          <Word>services,</Word>
        </span>
        <span data-row className={s.row} aria-hidden="true">
          <Word>
            <span data-slot className={s.slot}>
              <span className={s.slotTrack}>
                {slotWords.map((w, i) => (
                  <span key={i} className={`${s.slotItem} ${i > 0 && i < slotWords.length - 1 ? s.slotRoll : ""}`}>
                    {w}
                  </span>
                ))}
              </span>
            </span>
          </Word>{" "}
          <Word>specialities,</Word>
        </span>
        <span data-row className={s.row} aria-hidden="true">
          <Word>one</Word> <Word>address</Word>
        </span>
        <span data-row className={s.row} aria-hidden="true">
          <em className={s.accent}>
            <Word>in</Word> <Word>Chembur.</Word>
            <span data-rule className={s.rule} />
            <span data-star className={s.star}>
              <svg viewBox="0 0 10 10">
                <path d={STAR} fill="currentColor" />
              </svg>
            </span>
          </em>
        </span>
      </p>

      <div data-foot className={s.foot}>
        <span className={s.mark} aria-hidden="true">
          <svg viewBox="0 0 10 10" width="10" height="10">
            <path d={STAR} fill="currentColor" />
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
