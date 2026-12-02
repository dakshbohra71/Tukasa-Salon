"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

import s from "./sections.module.css";

/** Fades/slides children up once when they enter the viewport. No-op under reduced motion. */
export function Reveal({ children, as: Tag = "div", className = "", delay = 0 }: { children: ReactNode; as?: ElementType; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`${s.reveal} ${className}`} data-in={inView} style={delay ? { transitionDelay: `${delay * 140}ms` } : undefined}>
      {children}
    </Tag>
  );
}
