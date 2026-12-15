"use client";

import { useEffect, useRef } from "react";

type Props = { src: string; title: string; className?: string };

/**
 * Google Maps embed that re-loads itself when its box changes size or the screen's pixel density
 * changes. The embed lays out its map once, at load: after a rotation, a window resize across the
 * phone/desktop layouts, or Chrome's device toolbar switching density, it would otherwise keep
 * drawing the old, smaller map in one corner of the frame.
 */
export function MapEmbed({ src, title, className }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = ref.current!;
    let timer = 0;
    const reload = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        frame.src = src; // setting src again re-navigates the frame
      }, 400);
    };

    let size: { w: number; h: number } | null = null;
    const ro = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      if (size && (Math.abs(w - size.w) > 24 || Math.abs(h - size.h) > 24)) reload();
      if (!size || Math.abs(w - size.w) > 24 || Math.abs(h - size.h) > 24) size = { w, h };
    });
    ro.observe(frame);

    // pixel density changes (moving to another screen, device emulation) without a size change
    let mq: MediaQueryList;
    const onDensity = () => {
      mq.removeEventListener("change", onDensity);
      watchDensity();
      reload();
    };
    const watchDensity = () => {
      mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      mq.addEventListener("change", onDensity);
    };
    watchDensity();

    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onDensity);
      window.clearTimeout(timer);
    };
  }, [src]);

  return <iframe ref={ref} className={className} src={src} title={title} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />;
}
