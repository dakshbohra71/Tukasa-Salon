"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { SmartVideo } from "@/components/fx/SmartVideo";
import { BookButton } from "@/components/site/BookButton";
import { categoryMedia } from "@/content/home";
import { formatPrice } from "@/lib/booking/time";
import type { BookAction } from "@/lib/salon/book-action";
import type { Category, Service } from "@/lib/salon/types";
import s from "@/components/fx/fx.module.css";

gsap.registerPlugin(ScrollTrigger);

type Props = { categories: Category[]; services: Service[]; prices: boolean; bookingOpen: boolean; book: BookAction | null };

/**
 * Desktop and phones: the section pins and the category panels travel horizontally as you scroll
 * (phones keep the 9:16 cards; each card tilts into place and its photo drifts against the travel).
 * Reduced motion: a swipeable Reels-style 9:16 carousel (no pinning).
 */
export function ServicesShowcase({ categories, services, prices, bookingOpen, book }: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current!;
    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        mobile: "(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)",
      },
      (ctx) => {
        const track = section.querySelector<HTMLElement>("[data-track]")!;
        const bar = section.querySelector<HTMLElement>("[data-progress]");
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
        section.dataset.pinned = "true";
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (st) => bar && (bar.style.transform = `scaleX(${st.progress})`),
          },
        });
        if (ctx.conditions?.mobile) {
          section.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
            const along = { containerAnimation: tween, trigger: panel, scrub: true } as const;
            gsap.fromTo(panel, { rotate: 4, yPercent: 6 }, { rotate: 0, yPercent: 0, ease: "power1.out", scrollTrigger: { ...along, start: "left right", end: "center 55%" } });
            gsap.fromTo(panel.querySelector("[data-drift]"), { xPercent: -7, scale: 1.18 }, { xPercent: 7, scale: 1.18, ease: "none", scrollTrigger: { ...along, start: "left right", end: "right left" } });
          });
        }
        return () => {
          tween.scrollTrigger?.kill();
          tween.kill();
          delete section.dataset.pinned;
        };
      },
    );
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="services" data-chrome-zone="light" data-bg="ivory" className={s.showcase} aria-labelledby="services-title">
      <div className={s.showcaseViewport}>
        <div data-track className={s.showcaseTrack}>
          <div className={s.showcaseIntro}>
            <p className={s.eyebrow}>Our services</p>
            <h2 id="services-title" className={s.displayH2}>
              Everything, <em>under one roof</em>
            </h2>
            <p className={s.introText}>
              Hair, beauty, makeup and nails for every gender and age: everyday cuts, hair spa, colour, nail art and bridal makeup in Chembur.
            </p>
            <span className={s.hint} aria-hidden="true">
              <span className={s.hintDesktop}>Scroll</span>
              <span className={s.hintMobile}>Swipe</span>
              <svg width="28" height="10" viewBox="0 0 28 10" fill="none">
                <path d="M0 5h26M22 1l4 4-4 4" stroke="currentColor" />
              </svg>
            </span>
          </div>

          <div className={s.panelsRow}>
          {categories.map((c, i) => {
            const media = categoryMedia[c.id];
            const sig = services.filter((x) => x.categoryId === c.id && x.signature).slice(0, 3);
            const visual = (
              <>
                <span data-drift className={s.panelDrift}>
                  {media?.video ? (
                    <SmartVideo video={media.video} className={s.fill} label={media.photo.alt} />
                  ) : (
                    media && <Image src={media.photo.src} alt={media.photo.alt} fill sizes="(min-width: 1024px) 34vw, 82vw" style={{ objectPosition: media.photo.focus }} />
                  )}
                </span>
                <span className={s.panelShade} aria-hidden="true" />
                <span className={s.panelNumMobile} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </>
            );
            return (
              <article key={c.id} data-panel className={s.panel} aria-labelledby={`cat-${c.id}`}>
                {bookingOpen ? (
                  <Link href={`/book?category=${c.id}`} className={s.panelMedia} data-reveal data-cursor="Book" aria-label={`Book ${c.label} services`} tabIndex={-1}>
                    {visual}
                  </Link>
                ) : (
                  <div className={s.panelMedia} data-reveal data-cursor="View">
                    {visual}
                  </div>
                )}
                <div className={s.panelText}>
                  <span className={s.panelNum} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 id={`cat-${c.id}`} className={s.panelTitle}>
                    {c.label}
                  </h3>
                  {prices && sig.length > 0 && (
                    <ul className={s.sig}>
                      {sig.map((x) => (
                        <li key={x.id}>
                          <span>{x.name}</span>
                          <span className={s.sigPrice}>from {formatPrice(x.price)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {book && (
                    <BookButton action={book} query={`?category=${c.id}`} cta={`services-${c.id}`} className="btn-gold" magnetic>
                      Book {c.label.toLowerCase()}
                    </BookButton>
                  )}
                </div>
              </article>
            );
          })}
          </div>
        </div>
        <span className={s.progressTrack} aria-hidden="true">
          <span data-progress className={s.progressBar} />
        </span>
      </div>
    </section>
  );
}
