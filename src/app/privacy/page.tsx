import type { Metadata } from "next";

import { LegalPage } from "@/components/site/LegalPage";
import { site } from "@/lib/salon/content";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

/* Describes exactly what this website collects and why. Have the salon review before launch. */
export default function PrivacyPage() {
  const contact = site.contact.email ?? site.contact.phone;
  return (
    <LegalPage title="Privacy policy" updated="24 November 2026">
      <h2>What we collect</h2>
      <p>When you book online we collect your name, mobile number, the services, date and time you choose, and, if you give them, your email address and any notes you add.</p>
      <h2>Why we use it</h2>
      <p>
        Only to manage your appointment: to confirm it, send reminders, let you reschedule or cancel, and contact you about it if needed. If you tick the WhatsApp option we send these
        messages on WhatsApp. We don&apos;t sell your information or use it for unrelated marketing.
      </p>
      <h2>Who can see it</h2>
      <p>Salon staff who manage bookings, and the service providers that run this website, its database and message delivery, solely to provide the booking service.</p>
      <h2>Cookies and analytics</h2>
      <p>The website may use privacy-respecting analytics (Google Analytics, Meta Pixel) to understand which pages help people book. Your browser settings let you block these.</p>
      <h2>Your choices</h2>
      <p>
        You can ask us to correct or delete your booking information at any time
        {contact ? ` by contacting us at ${contact}` : " by contacting the salon"}, or in person at the salon.
      </p>
      <h2>Where we are</h2>
      <p>
        {site.name}, {site.address.lines.join(", ")}.
      </p>
    </LegalPage>
  );
}
