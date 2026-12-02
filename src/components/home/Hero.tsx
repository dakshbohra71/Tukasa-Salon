"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties } from "react";

import { useSmoothScroll } from "@/lib/smooth-scroll";
import s from "./Hero.module.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Photo = { src: StaticImageData; alt: string; focus?: string };

export type Fact = { label: string; href?: string };

export type HeroProps = {
  eyebrow: string;
  title: [string, string];
  lede: string;
  facts: Fact[];
  image: Photo;
  inset: Photo;
  caption: string;
  /** Primary CTA (online booking) is shown only when booking is open. */
  bookingOpen: boolean;
  secondary: { label: string; href: string };
  rating: { value: number; count: number; href: string } | null;
};

const d = (n: number) => ({ "--d": n }) as CSSProperties;

/*
 * Editorial hero.
 *  • Scroll (all devices): layers move at different depths as the hero leaves; no pinning.
 *  • Pointer (desktop): the arch tilts toward the cursor with counter-moving photo,
 *    a glare follows the cursor, the ambient glow drifts, buttons are magnetic.
 *  • Reduced motion: everything stays still.
 */
export function Hero({ eyebrow, title, lede, facts, image, inset, caption, bookingOpen, secondary, rating }: HeroProps) {
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useSmoothScroll();

  useGSAP(
    () => {
      const hero = root.current!;
      const q = gsap.utils.selector(hero);
      const mm = gsap.matchMedia();

      /* ---------------- scroll depth ---------------- */
      mm.add(
        {
          desktop: "(min-width: 1024px)",
          mobile: "(max-width: 1023.98px)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (ctx) => {
          const { desktop, reduce } = ctx.conditions as { desktop: boolean; mobile: boolean; reduce: boolean };
          if (reduce) return;

          const k = desktop ? 1 : 0.55;
          const kv = desktop ? 1 : 0.85; // photos keep most of the effect on phones
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
          });
          q("[data-depth]").forEach((el) => {
            tl.to(el, { y: -Number((el as HTMLElement).dataset.depth) * k, duration: 1 }, 0);
          });
          tl.to(q("[data-fade]"), { opacity: 0.12, duration: 0.55 }, 0.45)
            .to(q("[data-cue]"), { opacity: 0, y: -12, duration: 0.15 }, 0)
            .to(q("[data-dusk]"), { opacity: 0.55, duration: 0.5 }, 0.5);

          // Photos: on desktop they span the hero, so they share its timeline. On phones they sit
          // at the top of a tall hero, so their effect is timed to the photos leaving the screen.
          const visual = q("[data-visual]")[0];
          const photos = desktop
            ? tl
            : gsap.timeline({
                defaults: { ease: "none" },
                scrollTrigger: { trigger: visual, start: "top top", end: "bottom top", scrub: 0.6 },
              });
          photos
            // main arch trails the page and softly recedes
            .to(q("[data-frame]"), { y: 110 * kv, scale: 0.93, transformOrigin: "50% 0%", duration: 1 }, 0)
            // nearer layer rises faster and comes forward
            .to(q("[data-inset]"), { y: -90 * kv, scale: 1.04, duration: 1 }, 0)
            .fromTo(
              q("[data-media]"),
              { scale: 1.12, yPercent: -4, filter: "brightness(1)" },
              { scale: 1.0, yPercent: 5, filter: "brightness(0.72)", duration: 1 },
              0,
            )
            .to(q("[data-outline]"), { scale: 1.035, opacity: 0.4, transformOrigin: "50% 100%", duration: 1 }, 0);
        },
      );

      /* ---------------- pointer interaction (desktop, fine pointer) ---------------- */
      mm.add("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const frame = q("[data-frame]")[0] as HTMLElement;
        const media = q("[data-media]")[0] as HTMLElement;
        const outline = q("[data-outline]")[0] as HTMLElement;
        const insetEl = q("[data-inset]")[0] as HTMLElement;
        const arch = q("[data-arch]")[0] as HTMLElement;

        const set = {
          rotY: gsap.quickSetter(frame, "rotationY", "deg"),
          rotX: gsap.quickSetter(frame, "rotationX", "deg"),
          mediaX: gsap.quickSetter(media, "x", "px"),
          mediaY: gsap.quickSetter(media, "y", "px"),
          outX: gsap.quickSetter(outline, "x", "px"),
          outY: gsap.quickSetter(outline, "y", "px"),
          insetX: gsap.quickSetter(insetEl, "x", "px"),
          insetR: gsap.quickSetter(insetEl, "rotation", "deg"),
        };

        // target (t) and eased current (c) pointer position, -1..1 across the hero
        let tx = 0, ty = 0, cx = 0, cy = 0;
        const onMove = (e: PointerEvent) => {
          const r = hero.getBoundingClientRect();
          tx = ((e.clientX - r.left) / r.width) * 2 - 1;
          ty = ((e.clientY - r.top) / r.height) * 2 - 1;
        };
        const onLeave = () => {
          tx = 0;
          ty = 0;
        };
        const onArchMove = (e: PointerEvent) => {
          const r = arch.getBoundingClientRect();
          arch.style.setProperty("--ax", `${((e.clientX - r.left) / r.width) * 100}%`);
          arch.style.setProperty("--ay", `${((e.clientY - r.top) / r.height) * 100}%`);
        };

        const tick = () => {
          cx += (tx - cx) * 0.075;
          cy += (ty - cy) * 0.075;
          set.rotY(cx * 6);
          set.rotX(-cy * 4.5);
          set.mediaX(-cx * 16);
          set.mediaY(-cy * 12);
          set.outX(cx * 12);
          set.outY(cy * 9);
          set.insetX(cx * 26);
          set.insetR(cx * 1.5);
          hero.style.setProperty("--gx", `${50 + cx * 38}%`);
          hero.style.setProperty("--gy", `${45 + cy * 30}%`);
          hero.style.setProperty("--sheen", `${50 - cx * 50}%`);
        };

        hero.addEventListener("pointermove", onMove);
        hero.addEventListener("pointerleave", onLeave);
        arch.addEventListener("pointermove", onArchMove);
        gsap.ticker.add(tick);

        // magnetic buttons
        const magnets = (q("[data-magnetic]") as HTMLElement[]).map((el) => {
          const toX = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
          const toY = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            toX((e.clientX - (r.left + r.width / 2)) * 0.28);
            toY((e.clientY - (r.top + r.height / 2)) * 0.4);
          };
          const leave = () => {
            toX(0);
            toY(0);
          };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerleave", leave);
          return () => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", leave);
          };
        });

        return () => {
          hero.removeEventListener("pointermove", onMove);
          hero.removeEventListener("pointerleave", onLeave);
          arch.removeEventListener("pointermove", onArchMove);
          gsap.ticker.remove(tick);
          magnets.forEach((off) => off());
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" data-chrome-zone="dark" className={s.hero} aria-labelledby="hero-title">
      <div className={s.glow} aria-hidden="true" />

      <div className={s.inner}>
        {/* Outer wrappers carry scroll/cursor motion (GSAP); inner elements carry the load-in. */}
        <div className={s.copy}>
          <div data-depth="30" data-fade>
            <p className={`eyebrow ${s.eyebrow} ${s.rise}`} style={d(0)}>
              {eyebrow}
            </p>
          </div>
          <div data-depth="90" data-fade>
            <h1 id="hero-title" className={`${s.title} ${s.rise}`} style={d(1)}>
              {title[0]} <em>{title[1]}</em>
            </h1>
          </div>
          <div data-depth="60" data-fade>
            <p className={`${s.lede} ${s.rise}`} style={d(2)}>
              {lede}
            </p>
          </div>
          <div data-depth="45" data-fade>
            <div data-primary-cta className={`${s.ctas} ${s.rise}`} style={d(3)}>
              {bookingOpen && (
                <Link href="/book" data-magnetic data-cta="hero" className={`btn-gold ${s.shine}`}>
                  Book appointment
                </Link>
              )}
              <a
                href={secondary.href}
                data-magnetic
                className={bookingOpen ? "btn-outline" : `btn-gold ${s.shine}`}
                onClick={(e) => {
                  if (!secondary.href.startsWith("#")) return;
                  e.preventDefault();
                  scrollTo(secondary.href);
                }}
              >
                {secondary.label}
              </a>
            </div>
            {rating && (
              <a href={rating.href} target="_blank" rel="noopener noreferrer" className={`${s.rating} ${s.rise}`} style={d(4)}>
                <span className={s.ratingStar} aria-hidden="true">★</span>
                <strong>{rating.value.toFixed(1)}</strong> on Google · {rating.count} reviews
              </a>
            )}
          </div>
          <div data-depth="25" data-fade>
            <ul className={`${s.facts} ${s.rise}`} style={d(4)}>
              {facts.map((f, i) => (
                <li key={f.label}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {f.href ? (
                    <Link href={f.href} className={s.factLink}>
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

        <div data-visual className={s.visual}>
          <div data-frame className={s.frame}>
            <div className={s.float}>
            <div data-outline className={s.outline} aria-hidden="true">
              <div className={`${s.fill} ${s.rise}`} style={d(3)} />
            </div>
            <div data-arch className={`${s.arch} ${s.reveal}`}>
              <div data-media className={s.media}>
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  preload
                  quality={90}
                  sizes="(min-width: 1024px) 34rem, 90vw"
                  style={{ objectPosition: image.focus }}
                />
              </div>
              <div className={s.glare} aria-hidden="true" />
            </div>
            </div>
          </div>

          <div data-inset className={s.inset}>
            <div className={s.floatInset}>
            <div className={`${s.insetInner} ${s.rise}`} style={d(5)}>
              <Image
                src={inset.src}
                alt={inset.alt}
                fill
                quality={85}
                sizes="(min-width: 1024px) 14rem, 38vw"
                style={{ objectPosition: inset.focus }}
              />
            </div>
            </div>
          </div>

          <div data-fade>
            <p className={`${s.caption} ${s.rise}`} style={d(5)}>
              {caption}
            </p>
          </div>
        </div>
      </div>

      <div data-cue className={s.cueWrap}>
        <a
          href="#services"
          className={`${s.cue} ${s.rise}`}
          style={d(6)}
          aria-label="Scroll to services"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("#services");
          }}
        >
          Scroll
          <span className={s.cueLine} />
        </a>
      </div>
      <div data-dusk className={s.dusk} aria-hidden="true" />
    </section>
  );
}
