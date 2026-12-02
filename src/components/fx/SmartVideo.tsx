"use client";

import { useEffect, useRef, useState } from "react";

import type { Video } from "@/content/home";

/**
 * Muted looping video that only downloads/plays while on screen. The poster shows instantly;
 * with Save-Data or prefers-reduced-motion only the poster is shown.
 */
export function SmartVideo({ video, className, label }: { video: Video; className?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [posterOnly, setPosterOnly] = useState(false);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPosterOnly(true);
      return;
    }
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          void v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (posterOnly) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={video.poster} alt={label} className={className} />;
  }
  return (
    <video ref={ref} className={className} poster={video.poster} muted loop playsInline preload="none" aria-label={label}>
      {video.webm && <source src={video.webm} type="video/webm" />}
      <source src={video.mp4} type="video/mp4" />
    </video>
  );
}
