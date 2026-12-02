"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

import s from "@/components/fx/fx.module.css";

gsap.registerPlugin(ScrollTrigger);

type Props = { meaning: string[]; body: string; forEveryone: string };

/**
 * Desktop: pinned; the emblem slowly turns and grows, the paragraph fills grey → ivory word by
 * word and the four values appear one by one. Mobile / reduced motion: shown in full.
 */
export function StoryPinned({ meaning, body, forEveryone }: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current!;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const words = section.querySelectorAll("[data-word]");
      const values = section.querySelectorAll("[data-value]");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section, start: "top top", end: "+=160%", pin: true, scrub: 0.5, anticipatePin: 1 },
      });
      tl.fromTo(section.querySelector("[data-emblem]"), { rotate: -18, scale: 0.82 }, { rotate: 14, scale: 1.08, ease: "none", duration: 1 }, 0)
        .fromTo(words, { color: "rgba(241,234,223,0.18)" }, { color: "rgba(241,234,223,1)", stagger: 0.5 / words.length, duration: 0.1, ease: "none" }, 0.05)
        .fromTo(values, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.12, duration: 0.15, ease: "power2.out" }, 0.55)
        .fromTo(section.querySelector("[data-every]"), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.9);
      return () => tl.scrollTrigger?.kill();
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="about" data-chrome-zone="dark" data-bg="dark" className={s.story} aria-labelledby="about-title">
      <div className={s.storyInner}>
        <div className={s.storyEmblemWrap}>
          <div data-emblem className={s.storyEmblem} role="img" aria-label="The Tukasa lion emblem" />
        </div>
        <div>
          <p className={s.eyebrow}>Our story · The emblem</p>
          <h2 id="about-title" className={s.displayH2}>
            A lion at the <em>heart of it</em>
          </h2>
          <p className={s.storyBody}>
            {body.split(" ").map((word, i) => (
              <span key={i} data-word>
                {word}{" "}
              </span>
            ))}
          </p>
          <ul className={s.values}>
            {meaning.map((m, i) => (
              <li key={m} data-value>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {m}
              </li>
            ))}
          </ul>
          <p data-every className={s.every}>
            {forEveryone}
          </p>
        </div>
      </div>
    </section>
  );
}
