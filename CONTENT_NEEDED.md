# Content needed from Tukasa Salon

The site only shows information that is confirmed. Anything below that is missing is simply
**hidden** on the live site (no placeholders). Once supplied, most items can be entered in
**/admin → Services & hours**; the rest go in `src/lib/salon/content.ts`.

## ✔ Received

- **Service menu & prices** (services.pdf, 203 services): live in the price menu, homepage
  cards and booking flow (`src/lib/salon/menu.ts`).
- **Phone numbers** 91361 12072 and 81082 71379: shown in Visit us, footer, mobile
  "Call to book" bar and the booking page.

## 1. Required before online booking goes live

| Item | Where it goes | Currently |
|---|---|---|
| **Duration of each service** (the menu lists prices only) | /admin → Services (Minutes column) | Estimates; hidden on the live site |
| Opening hours for each day + weekly off day | /admin → Opening hours | Placeholder; hidden live |
| Holidays / special closures | /admin → Holidays | None |
| Booking rules: slot interval, buffer between appointments, how far ahead, minimum notice, cancellation cut-off, how many clients at once | /admin → Booking rules | Placeholder values |
| Tick **“Hours, durations and booking rules are confirmed”** | /admin → Publishing | Unticked, so online booking stays closed live |
| Supabase project URL + service-role key | Vercel env vars (see SETUP.md) | Not connected |

### Questions about the menu
- **Head massage** is listed twice: ₹500 (Hair styling, for women/men) and ₹499 (Massage). Which is right, or are they different services?
- **L'Oréal Hair Spa** appears twice at ₹1,200; shown once on the site.
- **"Pre lightening"** is listed under *Hair Smoothening & Botox*. Is that the intended section?
- **Bridal packages** (₹13,000 / ₹15,000 / ₹20,000): what does each include, and are they one visit or several? (We can show a "what's included" line.)
- **Toe gel nail polish ₹3,000** looks high next to gel nail paint ₹300. Please confirm.
- Spellings corrected on the website: *Rebounding → Rebonding*, *Smoking eyes → Smokey eyes*, *Smoothning → Smoothening*. Tell us if any should stay as printed.

## 2. Contact & social (each button appears once filled)

In `src/lib/salon/content.ts` → `contact`:
- ~~Which number is on WhatsApp?~~ Received 2026-12-03: +91 81082 71379 (WhatsApp buttons are live; automatic booking messages still need the WhatsApp Business API below)
- Email address
- Instagram handle (enables “Follow @…” in Gallery + footer)

## 3. Team (Team section + stylist step appear once added)

For each stylist: name, speciality, years of experience, a portrait photo
(put in `public/images/team/`), and which services they perform.
**Policy decision:** may customers choose a specific stylist? The original brief said staff
allocate stylists; the toggle is in /admin and is **off**.

## 4. Video (the cinematic layer is ready for it)

Real Tukasa footage only. Until supplied, each slot shows a salon photo with a slow zoom.
Put files in `public/videos/` and fill the `video` fields in `src/content/home.ts`.

| Slot | Format | Size |
|---|---|---|
| Hero loop | 1920×1080, 6–12 s, no audio, `.mp4` + `.webm` + `-poster.jpg` | under 5 MB |
| Hair / Beauty / Makeup / Nails panels | 1080×1920 vertical, 6–12 s, no audio, same 3 files each | under 3 MB each |

Note: `public/images/video.mp4` is the screen recording of the reference website (another
brand’s content). It is excluded from deployment in `.vercelignore`; please delete it.

## 5. Photography

- Category photos for Hair, Beauty, Makeup, Nails (currently real interior crops in monochrome)
- Before/after pairs **with client consent** (the draggable before/after sliders appear once added to `beforeAfter` in `src/content/home.ts`)
- Higher-resolution interior shots (current images are ~600 px wide and look soft on large screens)
- Optional: a short muted hero video loop
- **Homepage banner photo** (`public/images/hero-banner.jpg`): confirm it shows Tukasa Salon itself before going live. Mirrors and chairs differ from the other salon photos. A 2560px+ original would also be sharper (current: 1579px).
- Vector logo files (SVG/AI/PDF). The emblem is currently traced from the wall photo.

## 6. Reviews

- Real review quotes (name, rating, service) **or** a Google Places API key + Place ID
  (`GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID`) to pull rating and reviews live, daily.
- The rating counter, star fill and quote carousel are built; the carousel appears once real quotes exist.
- “Number of happy clients” counter: not shown (no real figure). Supply one if you want it.
- Without these the site shows the rating recorded from the Google listing on 18 Nov 2026
  (4.9 ★, 297 reviews) with a link to Google. Update `site.rating` periodically.

## 7. Offers (strip appears once added)

First-visit offer, bridal/party makeup packages, combos: title, short description, terms.

## 8. FAQ answers still needed

Shown only once answered (add to `site.faq`):
- Do you accept walk-ins?
- Which payment modes do you accept (UPI, card, cash)?
- Is parking available nearby?
- Which product brands do you use?
- Do you offer bridal makeup trials, and how far in advance should brides book?

## 9. Legal

- Review the **privacy policy** (`/privacy`): it describes only what the site collects.
- Supply **terms & conditions** if wanted (then set `site.termsAvailable = true`).
- Confirm the cancellation policy wording (generated from the booking rules).
- Legal entity name / GST number for the footer, if required.

## 10. Accounts (in the salon’s name)

- Vercel (Pro plan required for commercial use; also enables hourly reminder cron)
- Supabase (database)
- Meta Business + WhatsApp Business API (verification takes days–weeks; start early),
  plus approved message templates (see SETUP.md)
- Resend (email) with a verified sending domain
- Google Analytics 4 property ID, Meta Pixel ID
- Custom domain (e.g. tukasasalon.com)
