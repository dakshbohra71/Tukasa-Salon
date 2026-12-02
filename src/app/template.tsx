"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Re-mounts on every route change: lifts the curtain that FxRuntime lowered before navigating. */
export default function Template({ children }: { children: ReactNode }) {
  const [enter, setEnter] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    if (!html.dataset.leaving) return;
    setEnter(true);
    delete html.dataset.leaving;
    window.scrollTo(0, 0);
    const t = window.setTimeout(() => setEnter(false), 1000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <>
      {children}
      {enter && <div className="curtain" data-enter="true" aria-hidden="true" />}
    </>
  );
}
