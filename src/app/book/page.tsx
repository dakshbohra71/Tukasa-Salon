import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BookingClosed } from "@/components/booking/BookingClosed";
import { BookingFlow, type FlowMode } from "@/components/booking/BookingFlow";
import { BookingShell } from "@/components/booking/BookingShell";
import { bookableDays } from "@/lib/booking/availability";
import { getBookingManageToken } from "@/lib/booking/manage-cookie";
import { canChange, getBookingWithToken } from "@/lib/booking/service";
import { formatDate, formatTime } from "@/lib/booking/time";
import { bookingAvailability, getSalon } from "@/lib/salon/settings";

export const metadata: Metadata = {
  title: "Book an appointment",
  description: "Book hair, beauty, makeup and nail appointments at Tukasa Salon, Chembur. Instant confirmation, no advance payment.",
  alternates: { canonical: "/book" },
};
export const dynamic = "force-dynamic";

type Search = { category?: string; service?: string; reschedule?: string; t?: string };

export default async function BookPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const salon = await getSalon();
  const avail = bookingAvailability(salon);

  if (!avail.open) {
    return (
      <BookingShell>
        <BookingClosed />
      </BookingShell>
    );
  }

  if (sp.reschedule && sp.t) {
    redirect(`/api/bookings/${encodeURIComponent(sp.reschedule)}/session?t=${encodeURIComponent(sp.t)}&next=reschedule`);
  }

  let mode: FlowMode = { kind: "new" };
  if (sp.reschedule) {
    try {
      const token = await getBookingManageToken(sp.reschedule);
      const b = token ? await getBookingWithToken(sp.reschedule, token) : null;
      if (b && canChange(salon, b)) {
        mode = {
          kind: "reschedule",
          ref: b.ref,
          serviceIds: b.items.filter((i) => i.kind === "service").map((i) => i.id),
          addOnIds: b.items.filter((i) => i.kind === "addon").map((i) => i.id),
          stylist: b.stylistChoice === "specific" && b.stylistId ? b.stylistId : "any",
          current: `${formatDate(b.date)}, ${formatTime(b.startMin)}`,
        };
      }
    } catch {
      // If CRM is briefly unavailable while loading reschedule link, stay in standard new flow or let client retry
    }
  }

  const preset = (sp.service ?? "").split(",").filter((id) => salon.services.some((x) => x.id === id));
  const category = salon.categories.some((c) => c.id === sp.category) ? sp.category : undefined;

  return (
    <BookingShell preview={avail.preview}>
      <BookingFlow
        categories={salon.categories}
        services={salon.services}
        addOns={salon.addOns}
        stylists={salon.rules.allowStylistChoice ? salon.stylists : []}
        days={bookableDays(salon)}
        presetServiceIds={preset}
        initialCategory={category}
        cancelHours={Math.round(salon.rules.cancelCutoffMin / 60)}
        mode={mode}
      />
    </BookingShell>
  );
}
