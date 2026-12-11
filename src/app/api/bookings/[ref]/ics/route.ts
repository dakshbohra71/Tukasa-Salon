import { NextResponse, type NextRequest } from "next/server";

import { icsFile } from "@/lib/booking/calendar";
import { getBookingManageToken } from "@/lib/booking/manage-cookie";
import { getBookingWithToken } from "@/lib/booking/service";

export const dynamic = "force-dynamic";

/** GET /api/bookings/:ref/ics → calendar file */
export async function GET(req: NextRequest, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  const token = await getBookingManageToken(ref, req.nextUrl.searchParams.get("t"));
  const b = await getBookingWithToken(ref, token);
  if (!b) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  return new NextResponse(icsFile(b), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="tukasa-${b.ref}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
