"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { BeforeAfter } from "@/components/fx/BeforeAfter";
import type { Photo } from "@/content/home";
import s from "@/components/fx/fx.module.css";

gsap.registerPlugin(ScrollTrigger);

type Props = { photos: Photo[]; instagram: string | null; beforeAfter: { before: Photo; after: Photo; label: string }[] };

/** Three parallax columns (desktop), shared-element lightbox, optional before/after sliders. */
export function Gallery({ photos, instagram, beforeAfter }: Props) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);
  const cols = [0, 1, 2].map((c) => photos.map((p, i) => ({ p, i })).filter((_, i) => i % 3 === c));

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const columns = root.current!.querySelectorAll<HTMLElement>("[data-col]");
      const speeds = [-60, 40, -110];
      const tweens = Array.from(columns).map((col, i) =>
        gsap.fromTo(col, { y: -speeds[i] / 2 }, { y: speeds[i], ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.3 } }),
      );
      return () => tweens.forEach((t) => (t.scrollTrigger?.kill(), t.kill()));
    });
    // phones (2-column masonry): each photo drifts inside its tile instead of the columns moving
    mm.add("(max-width: 767.98px) and (prefers-reduced-motion: no-preference)", () => {
      root.current!.querySelectorAll<HTMLElement>("[data-tile-drift]").forEach((el, i) => {
        const d = i % 2 ? 7 : 5;
        gsap.fromTo(el, { yPercent: -d, scale: 1.16 }, { yPercent: d, scale: 1.16, ease: "none", scrollTrigger: { trigger: el.closest("button"), start: "top bottom", end: "bottom top", scrub: 0.3 } });
      });
    });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  return (
    <section ref={root} id="gallery" data-chrome-zone="light" data-bg="ivory" className={s.gallery} aria-labelledby="gallery-title">
      <div className={s.galleryInner}>
        <div className={s.galleryHead}>
          <p className={s.eyebrow}>Gallery</p>
          <h2 id="gallery-title" className={s.displayH2}>
            Inside <em>Tukasa</em>
          </h2>
          <p className={s.introText}>
            Warm light, brass, marble and teal leather: a calm space to take your time.
            {instagram && (
              <>
                {" "}
                <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer" className="link-draw">
                  Follow @{instagram}
                </a>
              </>
            )}
          </p>
        </div>

        <div className={s.cols}>
          {cols.map((col, c) => (
            <div key={c} data-col className={s.col}>
              {col.map(({ p, i }) => (
                <motion.button
                  key={i}
                  type="button"
                  layoutId={reduce ? undefined : `photo-${i}`}
                  className={s.tile}
                  onClick={() => setOpen(i)}
                  aria-label={`Open photo: ${p.alt}`}
                  data-cursor="View"
                >
                  <span data-reveal className={s.tileInner}>
                    <span data-tile-drift className={s.tileDrift}>
                      <Image src={p.src} alt={p.alt} sizes="(min-width: 768px) 30vw, 46vw" placeholder="blur" />
                    </span>
                  </span>
                </motion.button>
              ))}
            </div>
          ))}
        </div>

        {beforeAfter.length > 0 && (
          <div className={s.baGrid}>
            {beforeAfter.map((b) => (
              <BeforeAfter key={b.label} {...b} />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            className={s.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <motion.div layoutId={reduce ? undefined : `photo-${open}`} className={s.lbImage} onClick={(e) => e.stopPropagation()} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
              <Image src={photos[open].src} alt={photos[open].alt} sizes="92vw" quality={90} />
            </motion.div>
            <p className={s.lbCaption}>{photos[open].alt}</p>
            <button type="button" className={`${s.lbBtn} ${s.lbClose}`} aria-label="Close" onClick={close} autoFocus>
              ×
            </button>
            <button type="button" className={`${s.lbBtn} ${s.lbPrev}`} aria-label="Previous photo" onClick={(e) => (e.stopPropagation(), step(-1))}>
              ‹
            </button>
            <button type="button" className={`${s.lbBtn} ${s.lbNext}`} aria-label="Next photo" onClick={(e) => (e.stopPropagation(), step(1))}>
              ›
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
