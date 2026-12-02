import { NextResponse } from "next/server";

import { BookingError } from "@/lib/booking/service";

export function errorResponse(e: unknown) {
  if (e instanceof BookingError) {
    return NextResponse.json({ error: e.message, code: e.code, ...e.extra }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
