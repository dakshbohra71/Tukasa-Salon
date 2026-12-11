import { NextResponse, type NextRequest } from "next/server";

import { getBookingManageToken } from "@/lib/booking/manage-cookie";
import { rescheduleBooking } from "@/lib/booking/service";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { errorResponse } from "../../../_errors";

export const dynamic = "force-dynamic";

/** POST /api/bookings/:ref/reschedule  { date, startMin } (cookie or token fallback) */
export async function POST(req: NextRequest, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  if (rateLimited(`manage:${clientIp(req.headers)}`, 20)) return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const token = await getBookingManageToken(
    ref,
    typeof record.token === "string" ? record.token : undefined,
  );
  if (!token) return NextResponse.json({ error: "Booking session could not be verified." }, { status: 401 });
  try {
    const b = await rescheduleBooking(ref, { ...record, token });
    return NextResponse.json({ ref: b.ref, date: b.date, startMin: b.startMin });
  } catch (e) {
    return errorResponse(e);
  }
}
