import { NextResponse, type NextRequest } from "next/server";

import { getBookingManageToken } from "@/lib/booking/manage-cookie";
import { cancelBooking } from "@/lib/booking/service";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { errorResponse } from "../../../_errors";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  if (rateLimited(`manage:${clientIp(req.headers)}`, 20)) return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  let bodyToken: string | undefined;
  try {
    const raw = (await req.json()) as { token?: unknown };
    if (typeof raw?.token === "string") bodyToken = raw.token;
  } catch {}
  const token = await getBookingManageToken(ref, bodyToken);
  if (!token) return NextResponse.json({ error: "Booking session could not be verified." }, { status: 401 });
  try {
    const b = await cancelBooking(ref, token);
    return NextResponse.json({ status: b.status });
  } catch (e) {
    return errorResponse(e);
  }
}
