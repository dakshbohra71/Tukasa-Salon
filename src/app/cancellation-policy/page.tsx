import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalPage } from "@/components/site/LegalPage";
import { getSalon, showSchedule } from "@/lib/salon/settings";

export const metadata: Metadata = { title: "Cancellation policy", alternates: { canonical: "/cancellation-policy" } };
export const dynamic = "force-dynamic";

/* Built from the booking rules, so it always matches how the system behaves. */
export default async function CancellationPolicyPage() {
  const salon = await getSalon();
  if (!showSchedule(salon)) notFound(); // live site: only once the salon has confirmed its rules
  const h = Math.round(salon.rules.cancelCutoffMin / 60);
  const hours = `${h} hour${h === 1 ? "" : "s"}`;
  return (
    <LegalPage title="Cancellation policy" updated="24 November 2026">
      <h2>Free cancellation</h2>
      <p>You can cancel or reschedule your appointment online, free of charge, up to {hours} before it starts. Use the link on your booking confirmation.</p>
      <h2>Later changes</h2>
      <p>Within {hours} of your appointment, online changes close. Please contact the salon directly and we&apos;ll do our best to help.</p>
      <h2>No advance payment</h2>
      <p>We don&apos;t take any payment when you book, so there is nothing to refund. You pay at the salon after your appointment.</p>
    </LegalPage>
  );
}
