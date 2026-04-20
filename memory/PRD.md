# Pristine Window Cleaning LLC — Product Requirements Document

## Original Problem Statement
Modern website for **Pristine Window Cleaning LLC**  
4.2★ (5 reviews) · Window cleaning service · Closed · Opens 7 AM  
(505) 412-2300 · Serves White Rock, NM and nearby areas.

## User Choices (confirmed)
1. Full site with quote form + online booking calendar (option c)
2. 4.2★ Google rating + 5 placeholder testimonials (option a)
3. Clean, bright & airy light theme — crystal-clear glass aesthetic (option a)
4. Residential window cleaning only (option a)
5. Skip integrations for now

## Architecture
- **Backend**: FastAPI + MongoDB (motor). Pydantic v2 models with UUID ids, ISO datetime storage, `_id` excluded from responses.
- **Frontend**: React 19 + React Router + Tailwind + Shadcn UI + sonner (toasts) + date-fns + axios. `@/` alias via craco.
- **Fonts**: Outfit (headings), Manrope (body) via Google Fonts.
- **Palette**: sky-blue `brand` scale (50–900), primary `#0EA5E9`.
- **Deployment**: Supervisor-managed; backend `:8001`, frontend `:3000`, ingress routes `/api/*` to backend.

## User Personas
1. **Homeowner in White Rock, NM** — wants a fast, trustworthy way to book residential window cleaning.
2. **Business owner (Pristine staff)** — needs inbound bookings and quote requests captured centrally (database).

## Core Requirements (static)
- Modern single-page marketing site with clear CTAs.
- Online booking with date picker and time-window selection.
- Quote request capture (captured via same booking endpoint for MVP).
- Phone click-to-call, service area, hours, and 4.2★ trust signals prominent.
- Fully responsive, accessible (AA), data-testid on every interactive element.

## What's Been Implemented (2025-12-XX — MVP)
### Backend (`/app/backend/server.py`)
- `GET /api/` · `GET /api/health`
- `POST /api/bookings` — creates booking (validates future date, email format); fires email + SMS notifications via BackgroundTasks (both graceful no-op if keys missing)
- `GET /api/bookings` — list, newest first
- `POST /api/quotes` · `GET /api/quotes`
- **Admin** (passcode via `X-Admin-Passcode` header, default `pristine2025`):
  - `POST /api/admin/auth` — verify passcode
  - `GET /api/admin/bookings` · `GET /api/admin/quotes` · `GET /api/admin/stats`
- MongoDB collections: `bookings`, `quotes`

### Notifications (`/app/backend/notifications.py`)
- `send_email_notification` (Resend) — env: `RESEND_API_KEY`, `SENDER_EMAIL`, `OWNER_EMAIL`
- `send_sms_notification` (Twilio) — env: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `OWNER_PHONE`
- Both graceful: missing env → warning + return; never raise.
- `GET /api/` · `GET /api/health`
- `POST /api/bookings` — creates booking (validates future date, email format)
- `GET /api/bookings` — list, newest first
- `POST /api/quotes` — creates quote request
- `GET /api/quotes` — list, newest first
- MongoDB collections: `bookings`, `quotes`

### Frontend
- `Navbar` — sticky glassmorphic header, mobile menu, phone + Book Now
- `Hero` — crystal blue headline, 4.2★ badge, CTA, floating promo card
- `TrustBar` — 4 quick trust items (service area, hours, residential, streak-free)
- `Services` — bento grid (exterior feature, interior, screens & tracks, promise card)
- `Booking` — Shadcn Form + Calendar (Popover) + Select for time window, success banner + sonner toasts
- `Gallery` — 5-image bento grid
- `Testimonials` — 5 placeholder reviews + 4.2/5.0 summary card
- `Footer` — dark slate with contact, hours, quick links

## Verified
- Testing agent iteration 1: 100% backend, 100% frontend (booking end-to-end confirmed).

## Backlog
### P0 (none outstanding)
### P1
- Email/SMS notifications to owner when a booking is submitted (Resend / Twilio).
- Admin dashboard to view / mark bookings as confirmed.
- Real customer photo gallery (replace stock images).
### P2
- Stripe deposit for booking confirmation.
- Seasonal promotions module (spring/fall packages).
- Multi-city expansion (Los Alamos, Santa Fe) with per-area landing pages.
- Rate limiting / captcha on public POST endpoints.
- Blog / SEO pages for "window cleaning White Rock NM" keyword targeting.

## Next Tasks
- Connect owner email notifications on new booking (Resend).
- Add `/admin` read-only page listing bookings (behind simple passcode).
- Replace stock gallery images with real job photos once available.
