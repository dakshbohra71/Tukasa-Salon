import Link from "next/link";
import type { ReactNode } from "react";

import { BookingShell } from "@/components/booking/BookingShell";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <BookingShell>
      <article style={{ maxWidth: "44rem", margin: "0 auto", padding: "clamp(3rem, 8vh, 5rem) clamp(1.25rem, 4vw, 2rem) 6rem", lineHeight: 1.75 }}>
        <p className="eyebrow" style={{ color: "var(--color-champagne)", margin: 0 }}>
          Tukasa Salon
        </p>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: "clamp(2.4rem, 6vw, 3.5rem)", lineHeight: 1.05, margin: "1rem 0 0.5rem" }}>{title}</h1>
        <p style={{ color: "var(--color-taupe)", fontSize: "0.875rem", margin: "0 0 2.5rem" }}>Last updated {updated}</p>
        <div className="legal" style={{ color: "rgb(241 234 223 / 0.82)" }}>
          {children}
        </div>
        <p style={{ marginTop: "3rem" }}>
          <Link href="/" style={{ color: "var(--color-champagne)" }}>
            ← Back to site
          </Link>
        </p>
      </article>
    </BookingShell>
  );
}
