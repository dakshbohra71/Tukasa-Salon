import { NextResponse, type NextRequest } from "next/server";

import { availability, nextAvailable } from "@/lib/booking/service";
import { isValidDate } from "@/lib/booking/time";
import { getSalon } from "@/lib/salon/settings";
import { errorResponse } from "../_errors";

export const dynamic = "force-dynamic";

const list = (v: string | null) => (v ? v.split(",").filter(Boolean).slice(0, 8) : []);

/**
 * GET /api/availability?services=a,b&addons=x&stylist=any&date=YYYY-MM-DD
 * GET /api/availability?services=a,b&next=1   → first available { date, startMin }
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const q = { serviceIds: list(p.get("services")), addOnIds: list(p.get("addons")), stylist: p.get("stylist") || "any" };
  try {
    const salon = await getSalon();
    if (p.get("next")) {
      return NextResponse.json({ next: await nextAvailable(salon, q) }, { headers: { "Cache-Control": "no-store" } });
    }
    const date = p.get("date") ?? "";
    if (!isValidDate(date)) return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    const { slots, cart } = await availability(salon, { ...q, date });
    return NextResponse.json(
      { slots, durationMin: cart.durationMin, total: cart.total, totalFrom: cart.totalFrom },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
