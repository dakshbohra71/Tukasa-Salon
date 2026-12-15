import Image from "next/image";
import Link from "next/link";

import { Emblem, Wordmark } from "@/components/brand/Logo";
import { BookButton } from "@/components/site/BookButton";
import { howItWorks } from "@/content/home";
import { whatsappReady } from "@/lib/notify";
import { site, telHref, waHref } from "@/lib/salon/content";
import type { BookAction } from "@/lib/salon/book-action";
import type { Salon } from "@/lib/salon/types";
import mapStill from "../../../public/images/visit/map-chembur.jpg";
import { MapEmbed } from "./MapEmbed";
import { OpenStatus } from "./OpenStatus";
import { Reveal } from "./Reveal";
import { Head } from "./SectionHead";
import s from "./sections.module.css";


/* ------------------------------------------------------------------ 3 · Offers */
export function OffersStrip() {
  if (!site.offers.length) return null;
  return (
    <section data-bg="deep" className={`${s.section} ${s.deep}`} aria-labelledby="offers-title" style={{ paddingBlock: "clamp(3rem, 7vw, 5rem)" }}>
      <div className={s.inner}>
        <Head eyebrow="Offers" title={<span id="offers-title">Current offers</span>} />
        <div className={s.offers}>
          {site.offers.map((o) => (
            <div key={o.title} className={s.offer}>
              <h3>{o.title}</h3>
              <p>{o.detail}</p>
              <Link href={o.href ?? "/book"} className={s.textLink}>
                Book appointment
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 6 · Team */
export function TeamSection({ salon }: { salon: Salon }) {
  if (!salon.stylists.length) return null;
  return (
    <section id="team" data-chrome-zone="dark" data-bg="dark" className={s.section} aria-labelledby="team-title">
      <div className={s.inner}>
        <Head eyebrow="Meet the team" title={<span id="team-title">The people behind the chair</span>} />
        <div className={s.team}>
          {salon.stylists.map((m) => (
            <Reveal key={m.id} className={s.member}>
              <div className={s.memberPhoto} data-reveal data-cursor="View">{m.photo && <Image src={m.photo} alt={`${m.name}, ${m.speciality}`} fill sizes="(min-width: 768px) 25vw, 90vw" />}</div>
              <h3 data-scramble-hover>{m.name}</h3>
              <p>
                {m.speciality}
                {m.years ? ` · ${m.years} years` : ""}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 9 · How booking works */
export function HowItWorks({ book }: { book: BookAction | null }) {
  if (!book) return null;
  return (
    <section data-chrome-zone="light" data-bg="ivory" className={`${s.section} ${s.light}`} aria-labelledby="how-title">
      <div className={s.inner}>
        <Head center eyebrow="How booking works" title={<span id="how-title">{book.kind === "call" ? "Three steps, one call" : "Three steps, one minute"}</span>} />
        <ol className={s.steps}>
          {howItWorks(book.kind, whatsappReady()).map((st, i) => (
            <Reveal as="li" key={st.title} className={s.stepCard} delay={i}>
              <span className={s.stepNum}>{i + 1}</span>
              <h3>{st.title}</h3>
              <p>{st.text}</p>
            </Reveal>
          ))}
        </ol>
        <div className={s.stepsCta}>
          <BookButton action={book} cta="how-it-works" className="btn-gold" primary />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 10 · FAQ */
export function FaqSection({ faqs }: { faqs: { q: string; a: string }[] }) {
  return (
    <section id="faq" data-chrome-zone="dark" data-bg="dark" className={s.section} aria-labelledby="faq-title">
      <div className={s.inner}>
        <Head center eyebrow="FAQ" title={<span id="faq-title">Good to know</span>} />
        <div className={s.faq}>
          {faqs.map((f) => (
            <details key={f.q} className={s.faqItem}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 11 · Visit */
export function VisitSection({ salon, showHours, book }: { salon: Salon; showHours: boolean; book: BookAction | null }) {
  const { phone, whatsapp, email } = site.contact;
  const embed = `https://maps.google.com/maps?q=${encodeURIComponent(site.name)}&ll=${site.geo.lat},${site.geo.lng}&z=17&output=embed`;
  return (
    <section id="visit" data-chrome-zone="dark" data-bg="deep" className={`${s.section} ${s.deep}`} aria-labelledby="visit-title">
      <div className={`${s.inner} ${s.visit}`}>
        <div>
          <Head
            eyebrow="Visit us"
            title={
              <span id="visit-title">
                Find us in <em>Chembur</em>
              </span>
            }
          />
          <address className={s.address}>
            {site.address.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </address>
          {showHours && <OpenStatus hours={salon.hours} closures={salon.closures} />}
          {(phone || whatsapp || email || site.contact.instagram) && (
            <ul className={s.contactList}>
              {site.contact.phones.map((p) => (
                <li key={p}>
                  Phone:{" "}
                  <a href={telHref(p)} data-track="call_click" data-track-location="visit">
                    {p}
                  </a>
                </li>
              ))}
              {whatsapp && (
                <li>
                  WhatsApp:{" "}
                  <a href={waHref(whatsapp, site.whatsappMessage)} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-location="visit">
                    Message us
                  </a>
                </li>
              )}
              {email && (
                <li>
                  Email: <a href={`mailto:${email}`}>{email}</a>
                </li>
              )}
              {site.contact.instagram && (
                <li>
                  Instagram:{" "}
                  <a href={`https://instagram.com/${site.contact.instagram}`} target="_blank" rel="noopener noreferrer">
                    @{site.contact.instagram}
                  </a>
                </li>
              )}
            </ul>
          )}
          <div className={s.ctaRow}>
            {book && <BookButton action={book} cta="visit" className="btn-gold" primary />}
            <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-outline" data-cta="directions">
              Get directions
            </a>
          </div>
        </div>
        <div className={s.mapFrame}>
          {/* phones: a still map that opens Google Maps (no heavy embed, no scroll trap); desktop: the live map */}
          <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className={s.mapStill} data-cta="map" aria-label={`Open ${site.name} in Google Maps`}>
            <Image src={mapStill} alt="" fill sizes="(min-width: 900px) 1px, 100vw" className={s.mapStillImg} />
            <span className={s.mapPin} aria-hidden="true">
              <span className={s.mapPinLabel}>{site.name}</span>
              <svg viewBox="0 0 24 32" width="28" height="38">
                <path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.6 12 32 12 32s12-11.4 12-20.1C24 5.3 18.6 0 12 0Z" fill="currentColor" />
                <circle cx="12" cy="11.5" r="4.2" fill="#191817" />
              </svg>
            </span>
            <span className={s.mapOpen}>
              Open in Google Maps
              <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                <path d="M3 1h8v8M11 1 1 11" fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </span>
            <span className={s.mapCredit}>© OpenStreetMap contributors</span>
          </a>
          <MapEmbed className={s.map} src={embed} title={`Map showing ${site.name}, ${site.area}`} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 12 · Footer */
export function SiteFooter({ salon, showHours, links, book }: { salon: Salon; showHours: boolean; links: { label: string; href: string }[]; book: BookAction | null }) {
  const { phone, whatsapp, email, instagram } = site.contact;
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return (
    <footer className={s.footer} data-chrome-zone="dark" data-bg="deep">
      <div className={s.footGrid}>
        <div className={s.footBrand}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
            <Emblem size={40} />
            <Wordmark height={11} />
          </div>
          <p style={{ margin: 0, lineHeight: 1.6 }}>Unisex salon for hair, beauty, makeup and nails in Chembur, Mumbai.</p>
        </div>
        <div className={s.footCol}>
          <h3>Explore</h3>
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="link-draw">
                  {l.label}
                </a>
              </li>
            ))}
            {book && (
              <li>
                <BookButton action={book} cta="footer" icon={false} className="link-draw" />
              </li>
            )}
          </ul>
        </div>
        <div className={s.footCol}>
          <h3>{showHours ? "Hours" : "Visit"}</h3>
          <ul>
            {showHours
              ? [1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <li key={d}>
                    {days[d].slice(0, 3)}: {salon.hours[d] ? `${salon.hours[d]!.open}–${salon.hours[d]!.close}` : "Closed"}
                  </li>
                ))
              : site.address.lines.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
        <div className={s.footCol}>
          <h3>Contact</h3>
          <ul>
            {site.contact.phones.map((p) => (
              <li key={p}>
                <a href={telHref(p)} data-track="call_click" data-track-location="footer">
                  {p}
                </a>
              </li>
            ))}
            {whatsapp && (
              <li>
                <a href={waHref(whatsapp, site.whatsappMessage)} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-location="footer">
                  WhatsApp
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`}>{email}</a>
              </li>
            )}
            {instagram && (
              <li>
                <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              </li>
            )}
            <li>
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer">
                Google Maps
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className={s.footBase}>
        <span>© {new Date().getFullYear()} Tukasa Salon · Chembur, Mumbai</span>
        <span style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
          {salon.verified && <Link href="/cancellation-policy">Cancellation policy</Link>}
          <Link href="/privacy">Privacy policy</Link>
          {site.termsAvailable && <Link href="/terms">Terms</Link>}
        </span>
      </div>
    </footer>
  );
}
