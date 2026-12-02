import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { isAdmin } from "@/lib/admin/auth";
import { logout } from "./actions";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authed = await isAdmin();
  return (
    <div className={s.page}>
      <header className={s.top}>
        <span className={s.brand}>Tukasa · Admin</span>
        {authed && (
          <nav className={s.nav} aria-label="Admin">
            <Link href="/admin">Bookings</Link>
            <Link href="/admin/blocks">Time off</Link>
            <Link href="/admin/settings">Services &amp; hours</Link>
            <Link href="/" target="_blank">
              View site ↗
            </Link>
            <form action={logout}>
              <button type="submit" className={s.linkBtn}>
                Log out
              </button>
            </form>
          </nav>
        )}
      </header>
      <main className={s.main}>{children}</main>
    </div>
  );
}
