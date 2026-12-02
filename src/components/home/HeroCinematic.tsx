"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";

import { SmartVideo } from "@/components/fx/SmartVideo";
import type { Photo, Video } from "@/content/home";
import { useSmoothScroll } from "@/lib/smooth-scroll";
import s from "@/components/fx/fx.module.css";

gsap.registerPlugin(ScrollTrigger);

export type Fact = { label: string; href?: string };

type Props = {
  eyebrow: string;
  lines: string[][];
  lede: string;
  image: Photo;
  video: Video | null;
  facts: Fact[];
  bookingOpen: boolean;
  /** While online booking is closed, "Book appointment" calls the salon instead. */
  call: { href: string; phone: string } | null;
  secondary: { label: string; href: string };
  rating: { value: number; count: number; href: string } | null;
};

/** Full-bleed cinematic hero: Ken Burns media, mouse parallax, masked word-by-word headline. */
export function HeroCinematic({ eyebrow, lines, lede, image, video, facts, bookingOpen, call, secondary, rating }: Props) {
  const callToBook = !bookingOpen && call;
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useSmoothScroll();
  let w = 0;

  useEffect(() => {
    const hero = root.current!;
    // pause the slow zoom while the hero is out of view (no GPU work for an invisible layer)
    const vis = new IntersectionObserver(([e]) => (hero.dataset.offscreen = String(!e.isIntersecting)));
    vis.observe(hero);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => vis.disconnect();
    const media = hero.querySelector<HTMLElement>("[data-hero-media]")!;
    const content = hero.querySelector<HTMLElement>("[data-hero-content]")!;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.25 } })
        .to(media, { yPercent: 14, ease: "none" }, 0)
        .to(content, { y: -90, opacity: 0, ease: "none" }, 0)
        .to(hero.querySelector("[data-hero-dusk]"), { opacity: 0.7, ease: "none" }, 0);
    }, hero);

    let off = () => {};
    if (window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches) {
      const inner = hero.querySelector<HTMLElement>("[data-hero-parallax]")!;
      const qx = gsap.quickTo(inner, "x", { duration: 1.2, ease: "power3.out" });
      const qy = gsap.quickTo(inner, "y", { duration: 1.2, ease: "power3.out" });
      const onMove = (e: PointerEvent) => {
        qx(((e.clientX / window.innerWidth) * 2 - 1) * -18);
        qy(((e.clientY / window.innerHeight) * 2 - 1) * -12);
      };
      hero.addEventListener("pointermove", onMove);
      off = () => hero.removeEventListener("pointermove", onMove);
    }
    return () => {
      vis.disconnect();
      ctx.revert();
      off();
    };
  }, []);

  const fullTitle = lines.map((l) => l.join(" ")).join(" ");

  return (
    <section ref={root} id="top" data-chrome-zone="dark" data-bg="dark" className={s.hero} aria-labelledby="hero-title">
      <div data-hero-media className={s.heroMedia} data-cursor={video ? "Play" : undefined}>
        <div data-hero-parallax className={s.heroParallax}>
          <div className={s.kenburns}>
            {video ? (
              <SmartVideo video={video} className={s.heroFill} label={image.alt} />
            ) : (
              <Image src={image.src} alt={image.alt} fill preload quality={85} sizes="100vw" placeholder="blur" style={{ objectPosition: image.focus }} />
            )}
          </div>
        </div>
      </div>
      <div className={s.heroShade} aria-hidden="true" />
      <div data-hero-dusk className={s.heroDusk} aria-hidden="true" />

      <div data-hero-content className={s.heroContent}>
        <p className={`${s.heroEyebrow} ${s.intro}`} style={{ "--d": 0 } as CSSProperties}>
          {eyebrow}
        </p>
        <h1 id="hero-title" className={s.heroTitle}>
          <span className="sr-only">{fullTitle}</span>
          <span aria-hidden="true">
            {lines.map((line, li) => (
              <span key={li} className={`${s.line} ${li === lines.length - 1 ? s.lineItalic : ""}`}>
                {line.map((word) => {
                  const i = w++;
                  return (
                    <span key={word + i} className={s.wordMask}>
                      <span className={`${s.word} ${s.intro}`} style={{ "--d": i + 1 } as CSSProperties}>
                        {word}
                      </span>
                    </span>
                  );
                })}
              </span>
            ))}
          </span>
        </h1>
        <p className={`${s.heroLede} ${s.intro}`} style={{ "--d": w + 2 } as CSSProperties}>
          {lede}
        </p>
        <div data-primary-cta className={`${s.heroCtas} ${s.intro}`} style={{ "--d": w + 3 } as CSSProperties}>
          {bookingOpen && (
            <Link href="/book" data-magnetic data-cta="hero" className={`btn-gold ${s.shimmer} ${s.heroBtn}`}>
              Book appointment
            </Link>
          )}
          {callToBook && (
            <a href={call.href} data-magnetic data-cta="hero-call" data-track="call_click" data-track-location="hero" className={`btn-gold ${s.shimmer} ${s.heroBtn} ${s.callBtn}`} aria-label={`Book an appointment: call ${call.phone}`}>
              <svg className={s.ring} width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
              </svg>
              Book appointment
            </a>
          )}
          <a
            href={secondary.href}
            data-magnetic
            className={`${bookingOpen || callToBook ? "btn-outline" : "btn-gold"} ${s.heroBtn}`}
            onClick={(e) => {
              if (!secondary.href.startsWith("#")) return;
              e.preventDefault();
              scrollTo(secondary.href);
            }}
          >
            {secondary.label}
          </a>
          {callToBook && (
            <a href={call.href} className={s.callNote} data-track="call_click" data-track-location="hero-note">
              Bookings by phone · <span>{call.phone}</span>
            </a>
          )}
        </div>
        <div className={`${s.heroMeta} ${s.intro}`} style={{ "--d": w + 4 } as CSSProperties}>
          {rating && (
            <a href={rating.href} target="_blank" rel="noopener noreferrer" className={s.heroRating}>
              <span className={s.goldStar} aria-hidden="true">
                ★
              </span>
              <strong>{rating.value.toFixed(1)}</strong>&nbsp;on Google · {rating.count} reviews
            </a>
          )}
          <ul className={s.chips}>
            {facts.map((f) => (
              <li key={f.label}>
                {f.href ? (
                  <Link href={f.href} className="link-draw">
                    {f.label}
                  </Link>
                ) : (
                  f.label
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <a
        href="#services"
        className={`${s.scrollCue} ${s.intro}`}
        style={{ "--d": w + 5 } as CSSProperties}
        aria-label="Scroll to services"
        onClick={(e) => {
          e.preventDefault();
          scrollTo("#services");
        }}
      >
        Scroll
        <span className={s.scrollLine} />
      </a>
    </section>
  );
}
