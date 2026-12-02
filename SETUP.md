# Tukasa Salon: setup & operations

## Run locally
```bash
npm install
npm run dev            # http://localhost:3000
```
Locally, bookings are stored in `.data/` and test services/prices are used, with a
“local preview” ribbon on the booking page (never shown on the live site).

## Deploy
```bash
npx vercel deploy --prod
```
All settings come from environment variables; see `.env.example`.

## 1. Connect Supabase (turns on online booking on the live site)
1. Create a project at supabase.com (ideally in the salon’s name, region Mumbai/Singapore).
2. **SQL Editor** → paste and run `supabase/migrations/001_tukasa.sql`.
3. **Project Settings → API**: copy the Project URL and the `service_role` key.
4. In Vercel → Settings → Environment Variables add `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY` (Production + Preview), then redeploy.
5. Open `/admin`, enter the real services, prices, hours and rules, tick
   **“confirmed by the salon”** and save. Booking and the price menu go live immediately.

Double booking is prevented in the database: every booking runs inside a per-day lock and
re-checks the slot, and an exclusion constraint stops one stylist holding two overlapping
appointments.

## 2. Admin
Set `ADMIN_PASSWORD` in Vercel and redeploy. `/admin` then offers: today’s and upcoming
bookings (complete / no-show / cancel), **Time off** (block hours for the salon or a stylist)
and **Services & hours** (menu, add-ons, team, hours, holidays, rules).

## 3. WhatsApp (Meta Cloud API)
1. Verify the business in Meta Business Manager and add a WhatsApp number.
2. Create and get approved **utility templates** with body parameters
   `{{1}} name, {{2}} services, {{3}} date, {{4}} time, {{5}} booking ID`:
   `booking_confirmed`, `booking_cancelled`, `booking_rescheduled`, `booking_reminder`,
   and `salon_new_booking` (adds `{{6}}` = “New booking / Booking cancelled / …”).
3. Set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `SALON_WHATSAPP_NUMBER`.

## 4. Email (Resend)
Verify a sending domain at resend.com, then set `RESEND_API_KEY`, `EMAIL_FROM`,
`SALON_NOTIFY_EMAIL`.

## 5. Reminders (24 h and 2 h before)
`GET /api/cron/reminders` with header `Authorization: Bearer $CRON_SECRET`, **hourly**.
Vercel Cron allows hourly jobs on the Pro plan. Add to `vercel.json`:
```json
{ "crons": [{ "path": "/api/cron/reminders", "schedule": "0 * * * *" }] }
```
(Vercel sends the `CRON_SECRET` automatically.) On the Hobby plan use an external scheduler.

## 6. Analytics
Set `NEXT_PUBLIC_GA_ID` and/or `NEXT_PUBLIC_META_PIXEL_ID`. Events sent: `begin_booking`,
`view_service`, `select_slot`, `booking_complete`, `whatsapp_click`, `call_click`.

## 7. Custom domain
Vercel → Project → Domains → add the domain and follow the DNS instructions; then set
`NEXT_PUBLIC_SITE_URL` to it and redeploy.

## Where things live
| What | File |
|---|---|
| Facts: address, contact, rating, FAQ, story | `src/lib/salon/content.ts` |
| Default (test) menu, hours, rules | `src/lib/salon/defaults.ts` (overridden by /admin) |
| Homepage copy & photos | `src/content/home.ts` |
| Booking engine | `src/lib/booking/*` |
| Notifications | `src/lib/notify/index.ts` |
