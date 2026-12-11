import { NextRequest, NextResponse } from "next/server";
import { getBookingWithToken } from "@/lib/booking/service";
import { setBookingManageCookie } from "@/lib/booking/manage-cookie";

export const dynamic = "force-dynamic";

/**
 * Exchanges a one-click booking management token query param (`?t=`) for an
 * HttpOnly, SameSite=Lax cookie and redirects immediately without `?t=` in the URL.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  const cleanRef = ref.trim().toUpperCase();
  const token = req.nextUrl.searchParams.get("t")?.trim() ?? "";
  const nextTarget =
    req.nextUrl.searchParams.get("next") === "reschedule"
      ? `/book?reschedule=${encodeURIComponent(cleanRef)}`
      : `/book/confirmation/${encodeURIComponent(cleanRef)}`;

  const redirectUrl = new URL(nextTarget, req.url);
  const res = NextResponse.redirect(redirectUrl, { status: 302 });
  res.headers.set("Cache-Control", "private, no-store, no-cache, max-age=0");
  res.headers.set("Referrer-Policy", "no-referrer");

  if (!token) return res;

  try {
    const booking = await getBookingWithToken(cleanRef, token);
    if (booking) {
      setBookingManageCookie(res, booking.ref, token, req);
    }
  } catch {
    // Do not throw on transient CRM errors; confirmation page handles retry messaging safely.
  }

  return res;
}
