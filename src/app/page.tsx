import { BackdropMorph } from "@/components/fx/BackdropMorph";
import { Cursor } from "@/components/fx/Cursor";
import { Preloader } from "@/components/fx/Preloader";
import { Gallery } from "@/components/home/Gallery";
import { HeroCinematic } from "@/components/home/HeroCinematic";
import { PriceMenu } from "@/components/home/PriceMenu";
import { ReviewsShowcase } from "@/components/home/ReviewsShowcase";
import { FaqSection, HowItWorks, OffersStrip, SiteFooter, TeamSection, VisitSection } from "@/components/home/Sections";
import { StatementReveal } from "@/components/home/StatementReveal";
import { ServicesShowcase } from "@/components/home/ServicesShowcase";
import { StoryPinned } from "@/components/home/StoryPinned";
import { FloatingWhatsApp } from "@/components/site/FloatingWhatsApp";
import { FrameChrome, type NavLink } from "@/components/site/FrameChrome";
import { JsonLd } from "@/components/site/JsonLd";
import { MobileActionBar } from "@/components/site/MobileActionBar";
import { beforeAfter, gallery, hero, statement } from "@/content/home";
import { getRating } from "@/lib/google";
import { site, telHref, waHref } from "@/lib/salon/content";
import { bookingAvailability, getSalon, showPrices, showSchedule } from "@/lib/salon/settings";
import { SmoothScroll } from "@/lib/smooth-scroll";

// Settings can change from /admin; render per request (cheap) so changes appear immediately.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [salon, rating] = await Promise.all([getSalon(), getRating()]);
  const bookingOpen = bookingAvailability(salon).open;
  const prices = showPrices(salon);
  const schedule = showSchedule(salon);
  const cancelHours = Math.round(salon.rules.cancelCutoffMin / 60);

  const links: NavLink[] = [
    { label: "Services", href: "#services" },
    ...(prices ? [{ label: "Prices", href: "#prices" }] : []),
    { label: "Gallery", href: "#gallery" },
    ...(salon.stylists.length ? [{ label: "Team", href: "#team" }] : []),
    { label: "About", href: "#about" },
    { label: "Contact", href: "#visit" },
  ];

  const facts = [
    ...(bookingOpen ? [{ label: "Instant confirmation" }] : []),
    { label: "No advance payment" },
    ...(bookingOpen && schedule ? [{ label: "Free cancellation", href: "/cancellation-policy" }] : []),
  ];

  const faqs = [...site.faq, ...(schedule ? site.verifiedFaq(cancelHours) : [])];
  const wa = site.contact.whatsapp ? waHref(site.contact.whatsapp, site.whatsappMessage) : null;
  const tel = site.contact.phone ? telHref(site.contact.phone) : null;

  return (
    <SmoothScroll>
      <Preloader />
      <JsonLd salon={salon} showHours={schedule} showPrices={prices} />
      <BackdropMorph />
      <FrameChrome links={links} bookingOpen={bookingOpen} callHref={tel} />
      <main>
        <HeroCinematic
          eyebrow={hero.eyebrow}
          lines={hero.lines}
          lede={hero.lede}
          image={hero.image}
          video={hero.video}
          facts={facts}
          bookingOpen={bookingOpen}
          call={tel && site.contact.phone ? { href: tel, phone: site.contact.phone } : null}
          secondary={prices ? { label: "View prices", href: "#prices" } : { label: "Explore services", href: "#services" }}
          rating={{ value: rating.value, count: rating.count, href: site.mapsUrl }}
        />
        <StatementReveal
          {...statement(salon.services.length, salon.categories.length)}
          link={prices ? { label: "See the full menu", href: "#prices" } : { label: "Explore services", href: "#services" }}
        />
        <ServicesShowcase categories={salon.categories} services={salon.services} prices={prices} bookingOpen={bookingOpen} />
        <OffersStrip />
        {prices && <PriceMenu categories={salon.categories} services={salon.services} bookingOpen={bookingOpen} showDuration={schedule} />}
        <StoryPinned meaning={site.story.meaning} body={site.story.body} forEveryone={site.story.forEveryone} />
        <Gallery photos={gallery} instagram={site.contact.instagram} beforeAfter={beforeAfter} />
        <TeamSection salon={salon} />
        <ReviewsShowcase value={rating.value} count={rating.count} reviews={rating.reviews} mapsUrl={site.mapsUrl} asOf={rating.live ? null : site.rating.asOf} />
        <HowItWorks bookingOpen={bookingOpen} />
        <FaqSection faqs={faqs} />
        <VisitSection salon={salon} showHours={schedule} bookingOpen={bookingOpen} />
      </main>
      <SiteFooter salon={salon} showHours={schedule} links={links} bookingOpen={bookingOpen} />
      <MobileActionBar bookingOpen={bookingOpen} whatsappHref={wa} telHref={tel} />
      {wa && <FloatingWhatsApp href={wa} />}
      <Cursor />
    </SmoothScroll>
  );
}
