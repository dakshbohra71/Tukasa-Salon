"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";

import { SmartVideo } from "@/components/fx/SmartVideo";
import { BookButton } from "@/components/site/BookButton";
import type { Photo, Video } from "@/content/home";
import type { BookAction } from "@/lib/salon/book-action";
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
  book: BookAction | null;
  /** shown under the buttons while booking is by phone */
  phone: string | null;
  secondary: { label: string; href: string };
  rating: { value: number; count: number; href: string } | null;
};

/*
 * Runs during HTML parsing, before first paint, on every full page load: turns on the logo intro
 * (not for reduced motion, and not when the URL targets a section, e.g. /#prices), and starts the
 * page at the top so the intro is always seen. Failsafe: if the script below never takes over,
 * the intro removes itself after 6 s so the page is never stuck behind it.
 */
const INTRO_BOOT = `try{var h=document.documentElement;if(!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches){h.dataset.intro="1";if("scrollRestoration" in history)history.scrollRestoration="manual";setTimeout(function(){if(!h.dataset.introReady)delete h.dataset.intro},6000)}}catch(e){}`;

/**
 * Full-bleed cinematic hero: Ken Burns media, mouse parallax, masked word-by-word headline.
 * On load a full-screen Tukasa logo covers it; scrolling fades the logo away while the hero stays
 * pinned underneath, then the page scrolls on as usual.
 */
export function HeroCinematic({ eyebrow, lines, lede, image, video, facts, book, phone, secondary, rating }: Props) {
  const root = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const { scrollTo, lenis } = useSmoothScroll();
  let w = 0;

  // past the logo screen: one screen down, where the hero un-pins
  const skipIntro = (immediate = false) => {
    const y = window.innerHeight;
    if (window.scrollY >= y - 2) return;
    if (lenis) lenis.scrollTo(y, { duration: 1.4, immediate });
    else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
  };

  // keyboard users: the first Tab skips the logo screen so focus never lands on hidden links
  useEffect(() => {
    if (!document.documentElement.dataset.intro) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" && window.scrollY < window.innerHeight - 2) skipIntro(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const hero = root.current!;
    const intro = introRef.current!;
    const html = document.documentElement;
    // pause the slow zoom while the hero is out of view (no GPU work for an invisible layer)
    const vis = new IntersectionObserver(([e]) => (hero.dataset.offscreen = String(!e.isIntersecting)));
    vis.observe(hero);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => vis.disconnect();
    const media = hero.querySelector<HTMLElement>("[data-hero-media]")!;
    const content = hero.querySelector<HTMLElement>("[data-hero-content]")!;
    const withIntro = Boolean(html.dataset.intro);
    if (withIntro) {
      html.dataset.introReady = "1";
      window.scrollTo(0, 0);
    }
    const ctx = gsap.context(() => {
      // 1 · logo intro: the hero stays pinned while the logo screen fades away over one screen of scroll
      if (withIntro) {
        // the headline's load-in animation waits (CSS) until the logo is mostly gone
        const reveal = (p: number) => {
          if (p > 0.3 && !hero.dataset.revealed) hero.dataset.revealed = "true";
        };
        gsap
          .timeline({
            scrollTrigger: { trigger: hero, start: "top top", end: "+=100%", pin: true, scrub: 0.3, anticipatePin: 1, onUpdate: (st) => reveal(st.progress), onRefresh: (st) => reveal(st.progress) },
          })
          .to(intro.querySelector("[data-intro-mark]"), { scale: 1.14, yPercent: -10, ease: "none" }, 0)
          // explicit start: the cue is still fading in (CSS) when this is created
          .fromTo(intro.querySelector("[data-intro-cue]"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, ease: "none" }, 0)
          .fromTo(intro, { autoAlpha: 1 }, { autoAlpha: 0, ease: "none" }, 0)
          .fromTo(media, { scale: 1.08 }, { scale: 1, ease: "none" }, 0);
      }
      // 2 · once the hero is free, it drifts and fades as it scrolls away
      const from = () => (withIntro ? window.innerHeight : 0);
      gsap
        .timeline({ scrollTrigger: { trigger: hero, start: from, end: () => from() + hero.offsetHeight, scrub: 0.25, invalidateOnRefresh: true } })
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
    <>
    <div ref={introRef} className={s.logoIntro} aria-hidden="true" onClick={() => skipIntro()}>
      <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT }} />
      <div data-intro-mark className={s.logoIntroMark}>
        <span className={s.logoIntroEmblem} />
        <span className={s.logoIntroWord} />
        <span className={s.logoIntroPlace}>Chembur · Mumbai</span>
      </div>
      <span data-intro-cue className={s.logoIntroCue}>
        Scroll
        <span className={s.scrollLine} />
      </span>
    </div>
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
          {book && <BookButton action={book} cta="hero" magnetic className={`btn-gold ${s.shimmer} ${s.heroBtn} ${s.callBtn}`} iconClassName={s.ring} />}
          <a
            href={secondary.href}
            data-magnetic
            className={`${book ? "btn-outline" : "btn-gold"} ${s.heroBtn}`}
            onClick={(e) => {
              if (!secondary.href.startsWith("#")) return;
              e.preventDefault();
              scrollTo(secondary.href);
            }}
          >
            {secondary.label}
          </a>
          {book?.kind === "call" && phone && (
            <BookButton action={book} cta="hero-note" icon={false} className={s.callNote}>
              Bookings by phone · <span>{phone}</span>
            </BookButton>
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
    </>
  );
}
