"use client";

import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Site-wide micro-interactions, all progressive enhancements:
 *  • [data-reveal]      curtain image reveal when scrolled into view
 *  • .btn-gold/.btn-outline  hover fill grows from the cursor position
 *  • [data-magnetic]    buttons pull toward the cursor (desktop, fine pointer)
 *  • [data-scramble-hover]  text scrambles then resolves on hover
 *  • internal links to another page play the gold-line curtain before navigating
 * Everything is skipped for prefers-reduced-motion.
 */
export function FxRuntime() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduce) {
      delete html.dataset.fx;
      return;
    }
    html.dataset.fx = "on";

    /* ---- image reveals ---- */
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.in = "true";
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const scan = (root: ParentNode) => root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    scan(document);
    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n instanceof HTMLElement && (n.matches("[data-reveal]") ? io.observe(n) : scan(n)));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    /* ---- fill-from-cursor ---- */
    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(".btn-gold, .btn-outline");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOver);

    /* ---- magnetic ---- */
    const magnets = new WeakMap<HTMLElement, { x: gsap.QuickToFunc; y: gsap.QuickToFunc }>();
    let current: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      if (!fine) return;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-magnetic]");
      if (current && current !== el) {
        const m = magnets.get(current);
        m?.x(0);
        m?.y(0);
        current = null;
      }
      if (!el) return;
      let m = magnets.get(el);
      if (!m) {
        m = { x: gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" }), y: gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" }) };
        magnets.set(el, m);
      }
      const r = el.getBoundingClientRect();
      m.x((e.clientX - (r.left + r.width / 2)) * 0.3);
      m.y((e.clientY - (r.top + r.height / 2)) * 0.4);
      current = el;
    };
    document.addEventListener("pointermove", onMove);

    /* ---- hover scramble ---- */
    const running = new WeakSet<HTMLElement>();
    const onEnter = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-scramble-hover]");
      if (!el || running.has(el)) return;
      const final = el.dataset.text ?? el.textContent ?? "";
      el.dataset.text = final;
      running.add(el);
      const p = { v: 0 };
      gsap.to(p, {
        v: 1,
        duration: 0.6,
        ease: "power2.out",
        onUpdate: () => {
          const n = Math.floor(p.v * final.length);
          el.textContent = [...final].map((ch, i) => (i < n || ch === " " ? ch : SCRAMBLE[(Math.random() * 26) | 0])).join("");
        },
        onComplete: () => {
          el.textContent = final;
          running.delete(el);
        },
      });
    };
    document.addEventListener("pointerover", onEnter);

    /* ---- page curtain on route change ---- */
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
      // capture phase: runs before Next.js <Link>, which then sees defaultPrevented and skips
      e.preventDefault();
      html.dataset.leaving = "true";
      window.setTimeout(() => router.push(url.pathname + url.search + url.hash), 430);
    };
    document.addEventListener("click", onClick, true);

    return () => {
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOver);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onEnter);
      document.removeEventListener("click", onClick, true);
    };
  }, [router, pathname]);

  return <div className="curtain" aria-hidden="true" />;
}
