"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { BookButton } from "@/components/site/BookButton";
import type { BookAction } from "@/lib/salon/book-action";
import type { Review } from "@/lib/salon/content";
import s from "@/components/fx/fx.module.css";

type Props = { value: number; count: number; reviews: Review[]; mapsUrl: string; asOf: string | null; book: BookAction | null };

/** Rating counter + gold star fill on view, and an auto-advancing quote carousel (real reviews only). */
export function ReviewsShowcase({ value, count, reviews, mapsUrl, asOf, book }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  // same first render on server and client (avoids a hydration mismatch); final values set after mount
  const [shown, setShown] = useState({ v: 0, c: 0, on: false });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce) {
      setShown({ v: value, c: count, on: true });
      return;
    }
    const el = ref.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const run = (now: number) => {
          const k = Math.min(1, (now - start) / 1600);
          const ease = 1 - Math.pow(1 - k, 3);
          setShown({ v: value * ease, c: Math.round(count * ease), on: true });
          if (k < 1) requestAnimationFrame(run);
        };
        requestAnimationFrame(run);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce, value, count]);

  useEffect(() => {
    if (reviews.length < 2 || paused || reduce) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % reviews.length), 6500);
    return () => window.clearInterval(t);
  }, [reviews.length, paused, reduce]);

  const r = reviews[i];
  return (
    <section ref={ref} id="reviews" data-chrome-zone="dark" data-bg="espresso" className={s.reviews} aria-labelledby="reviews-title">
      <div className={s.reviewsInner}>
        <p className={s.eyebrow}>Reviews</p>
        <h2 id="reviews-title" className={s.displayH2}>
          Loved in <em>Chembur</em>
        </h2>
        <div className={s.ratingRow}>
          <span className={s.ratingBig} aria-hidden="true">
            {shown.v.toFixed(1)}
          </span>
          <div className={s.ratingMeta}>
            <span className={s.stars} style={{ "--fill": shown.on ? `${(value / 5) * 100}%` : "0%" } as React.CSSProperties} aria-hidden="true">
              <span className={s.starsBase}>★★★★★</span>
              <span className={s.starsFill}>★★★★★</span>
            </span>
            <span>
              Rated {value.toFixed(1)} out of 5 from <span aria-hidden="true">{shown.c}</span>
              <span className="sr-only">{count}</span> Google reviews{asOf ? ` (as of ${asOf})` : ""}
            </span>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="link-draw" style={{ justifySelf: "start" }}>
              Read all reviews on Google
            </a>
          </div>
        </div>

        {r && (
          <div className={s.quoteWrap} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label="Google reviews">
            <AnimatePresence mode="wait">
              <motion.figure
                key={i}
                className={s.quote}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -16 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className={s.goldStar} aria-label={`${r.rating} out of 5 stars`}>
                  {"★".repeat(Math.round(r.rating))}
                </span>
                <blockquote>“{r.text.length > 320 ? `${r.text.slice(0, 317)}…` : r.text}”</blockquote>
                <figcaption>
                  {r.author}
                  {r.service ? ` · ${r.service}` : ""}
                  {r.date ? ` · ${r.date}` : ""}
                </figcaption>
              </motion.figure>
            </AnimatePresence>
            {reviews.length > 1 && (
              <div className={s.quoteNav}>
                <button type="button" aria-label="Previous review" onClick={() => setI((n) => (n - 1 + reviews.length) % reviews.length)}>
                  ←
                </button>
                <span aria-live="polite">
                  {i + 1} / {reviews.length}
                </span>
                <button type="button" aria-label="Next review" onClick={() => setI((n) => (n + 1) % reviews.length)}>
                  →
                </button>
              </div>
            )}
          </div>
        )}
        {book && (
          <div className={s.reviewsCta}>
            <BookButton action={book} cta="reviews" className="btn-gold" primary />
          </div>
        )}
      </div>
    </section>
  );
}
