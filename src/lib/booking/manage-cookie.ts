import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

const COOKIE_PREFIX = "tukasa_bk_";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export function bookingManageCookieName(ref: string): string {
  const clean = ref.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  return clean ? `${COOKIE_PREFIX}${clean}` : "";
}

export function shouldUseSecureCookie(req?: Pick<NextRequest, "headers" | "nextUrl">): boolean {
  if (process.env.VERCEL === "1") return true;
  const proto = req?.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (proto === "https") return true;
  if (req?.nextUrl?.protocol === "https:") return true;
  const host = (req?.headers.get("host") ?? req?.nextUrl?.host ?? "").toLowerCase();
  const isLocalHost =
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host === "127.0.0.1" ||
    host.startsWith("127.0.0.1:");
  if (isLocalHost) return false;
  return process.env.NODE_ENV === "production";
}

export function setBookingManageCookie(
  res: NextResponse,
  ref: string,
  token: string,
  req?: Pick<NextRequest, "headers" | "nextUrl">,
): void {
  const name = bookingManageCookieName(ref);
  if (!name || !token.trim()) return;
  res.cookies.set({
    name,
    value: token.trim(),
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getBookingManageToken(
  ref: string,
  fallbackToken?: string | null,
): Promise<string | undefined> {
  const name = bookingManageCookieName(ref);
  if (name) {
    const store = await cookies();
    const fromCookie = store.get(name)?.value?.trim();
    if (fromCookie) return fromCookie;
  }
  const fallback = fallbackToken?.trim();
  return fallback || undefined;
}
