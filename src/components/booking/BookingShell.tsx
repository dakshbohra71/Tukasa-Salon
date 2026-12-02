import Link from "next/link";
import type { ReactNode } from "react";

import { LogoLockup } from "@/components/brand/Logo";
import s from "./Booking.module.css";

/** Shared frame for booking pages. `preview` shows a local-only ribbon (never on the live site). */
export function BookingShell({ children, preview = false }: { children: ReactNode; preview?: boolean }) {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Link href="/" aria-label="Tukasa Salon home">
          <LogoLockup emblemSize={32} wordmarkHeight={10} />
        </Link>
        <Link href="/" className={s.back}>
          <svg width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
            <path d="M16 5H1M5 1 1 5l4 4" stroke="currentColor" />
          </svg>
          Back to site
        </Link>
      </header>
      {preview && (
        <p className={s.ribbon} role="note">
          Local preview with test data. This notice and the test prices never appear on the live site.
        </p>
      )}
      <main>{children}</main>
    </div>
  );
}
