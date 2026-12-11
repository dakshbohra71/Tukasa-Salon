import { NextResponse } from "next/server";

import { CrmClientError } from "@/lib/booking/crm-client";
import { BookingError } from "@/lib/booking/service";

export function errorResponse(e: unknown) {
  if (e instanceof BookingError || e instanceof CrmClientError) {
    return NextResponse.json({ error: e.message, code: e.code, ...e.extra }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
