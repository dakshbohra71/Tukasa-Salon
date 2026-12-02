"use client";

import { motion, useReducedMotion } from "framer-motion";

const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  const r = 70 + (i % 3) * 22;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, s: 3 + (i % 3) * 1.5, d: (i % 6) * 0.03 };
});

/** Gold checkmark that draws itself, with a subtle particle burst (new bookings only). */
export function ConfirmMark({ burst }: { burst: boolean }) {
  const reduce = useReducedMotion();
  const draw = reduce ? { duration: 0 } : { duration: 0.7, ease: [0.65, 0, 0.35, 1] as const };
  return (
    <div style={{ position: "relative", width: "4.5rem", height: "4.5rem", marginBottom: "1.75rem" }} aria-hidden="true">
      <svg viewBox="0 0 72 72" width="72" height="72" fill="none">
        <motion.circle cx="36" cy="36" r="34" stroke="var(--color-gold)" strokeWidth="1.2" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={draw} />
        <motion.path
          d="M22 37l9.5 9.5L51 27"
          stroke="var(--color-gold)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={reduce ? draw : { ...draw, delay: 0.55, duration: 0.5 }}
        />
      </svg>
      {burst &&
        !reduce &&
        PARTICLES.map((p, i) => (
          <motion.span
            key={i}
            style={{ position: "absolute", left: "50%", top: "50%", width: p.s, height: p.s, borderRadius: "50%", background: i % 2 ? "var(--color-gold)" : "var(--color-champagne)" }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
            animate={{ x: p.x, y: p.y, opacity: [0, 1, 0], scale: 1 }}
            transition={{ duration: 1.1, delay: 0.9 + p.d, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
    </div>
  );
}
