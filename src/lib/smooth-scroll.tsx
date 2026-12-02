"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger);
// Showing/hiding the mobile address bar resizes the viewport; don't recalculate every trigger for it.
ScrollTrigger.config({ ignoreMobileResize: true });

type ScrollTo = (target: string | number | HTMLElement, opts?: { immediate?: boolean }) => void;

const SmoothScrollContext = createContext<{ scrollTo: ScrollTo; lenis: Lenis | null }>({
  scrollTo: () => {},
  lenis: null,
});

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock.
 * Disabled when the visitor prefers reduced motion (native scrolling is used instead).
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const instance = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: false });
    lenisRef.current = instance;
    setLenis(instance);

    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  const scrollTo = useCallback<ScrollTo>((target, opts) => {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (el === null) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.6, immediate: opts?.immediate });
    } else if (typeof el === "number") {
      window.scrollTo({ top: el });
    } else {
      el.scrollIntoView();
    }
  }, []);

  return <SmoothScrollContext.Provider value={{ scrollTo, lenis }}>{children}</SmoothScrollContext.Provider>;
}

export const useSmoothScroll = () => useContext(SmoothScrollContext);
