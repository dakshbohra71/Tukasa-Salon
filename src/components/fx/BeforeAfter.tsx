"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";

import type { Photo } from "@/content/home";
import s from "./fx.module.css";

/** Before/after comparison with a draggable gold handle (also keyboard-operable via a range input). */
export function BeforeAfter({ before, after, label }: { before: Photo; after: Photo; label: string }) {
  const [pos, setPos] = useState(50);
  return (
    <figure className={s.ba} style={{ "--pos": `${pos}%` } as CSSProperties}>
      <div className={s.baFrame} data-cursor="Drag">
        <Image src={after.src} alt={after.alt} fill sizes="(min-width: 768px) 45vw, 92vw" />
        <div className={s.baBefore}>
          <Image src={before.src} alt={before.alt} fill sizes="(min-width: 768px) 45vw, 92vw" />
        </div>
        <span className={s.baHandle} aria-hidden="true">
          <span>‹ ›</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className={s.baRange}
          aria-label={`Compare before and after: ${label}`}
        />
        <span className={`${s.baTag} ${s.baTagL}`}>Before</span>
        <span className={`${s.baTag} ${s.baTagR}`}>After</span>
      </div>
      <figcaption className={s.baCaption}>{label}</figcaption>
    </figure>
  );
}
