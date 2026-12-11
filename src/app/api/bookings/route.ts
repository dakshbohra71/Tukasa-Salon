import { NextResponse, type NextRequest } from "next/server";

import { setBookingManageCookie } from "@/lib/booking/manage-cookie";
import { createBooking } from "@/lib/booking/service";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { errorResponse } from "../_errors";

export const dynamic = "force-dynamic";

/** POST /api/bookings — validated and slot-checked on the server. */
export async function POST(req: NextRequest) {
  if (rateLimited(`book:${clientIp(req.headers)}`)) {
    return NextResponse.json({ error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const { booking, token } = await createBooking(body);
    if (!token) return NextResponse.json({ error: "This booking was already submitted.", ref: booking.ref, code: "duplicate_submit" }, { status: 409 });
    const res = NextResponse.json({ ref: booking.ref }, { status: 201 });
    setBookingManageCookie(res, booking.ref, token, req);
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
