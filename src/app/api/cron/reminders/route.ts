import { NextResponse, type NextRequest } from "next/server";

import { sendDueReminders } from "@/lib/booking/service";
import { errorResponse } from "../../_errors";

export const dynamic = "force-dynamic";

/**
 * Sends 24-hour and 2-hour reminders. Call hourly with `Authorization: Bearer $CRON_SECRET`
 * (Vercel Cron on the Pro plan, or any external scheduler).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendDueReminders());
  } catch (e) {
    return errorResponse(e);
  }
}
