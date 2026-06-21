# ZeroDrop MobilityTech — Phases 1–5 (Foundation through Admin Dashboard)

This is a **multi-phase build**. A platform of this size (customer app, technician app, admin dashboard, AI routing microservice, full deployment) cannot be delivered as working, tested code in a single pass. Phases 1–5 give you a real, runnable backend, AI service, both mobile apps, and the admin dashboard, all verified. Phase 6 builds on top of it.

## Architecture

```mermaid
graph TD
    CustomerApp[Customer App - React Native/Expo] -->|REST + WebSocket| API[Backend API - Express]
    TechApp[Technician App - React Native/Expo] -->|REST + WebSocket| API
    AdminDash[Admin Dashboard - React/Vite] -->|REST| API
    API --> DB[(PostgreSQL via Prisma)]
    API -->|HTTP| AIRoute[AI Routing Service - FastAPI + OR-Tools]
    API --> Stripe[Stripe]
    API --> FCM[Firebase Cloud Messaging]
    API --> S3[Object Storage]
    Nginx[Nginx Reverse Proxy] --> API
```

## What's built

### Phase 1 — Foundation
Database schema, Express skeleton (security/logging/error-handling middleware, Socket.io), JWT auth with rotating refresh tokens, 4-language i18n, city/pricing module, Docker/Nginx.

### Phase 2 — Core platform logic
Full booking lifecycle, technician assignment fallback, dynamic pricing, Stripe payments + webhooks, S3 photo upload, technician self-service, admin analytics, notifications.

### Phase 3 — AI routing microservice (`ai-routing-service/`)
`/assign`, `/optimize-route` (real OR-Tools TSP solver), `/predict-demand`. 8/8 tests passing, verified live with curl.

### Phase 4 — Mobile apps (`mobile/`)
npm-workspaces monorepo (`shared/` + `customer-app/` + `technician-app/`), all type-checked with zero errors against the real installed dependency tree.

### Phase 4.5 — Country-first onboarding (added on request)
Both apps now open with a **country selection screen before anything else** — login, registration, even the language picker are downstream of this choice:

- Picking a country (🇳🇬 Nigeria, 🇪🇸 Spain, 🇬🇧 UK, 🇩🇪 Germany, 🇫🇷 France) immediately sets the app's language to that country's default (e.g. Nigeria → Yoruba, Spain → Spanish) via `useAppStore.selectCountry`-equivalent flow, while still letting the person override the language later from the in-app switcher.
- The customer app then fetches active cities in that country: zero cities lets them through with a "not supported yet" booking message, one city auto-selects it, multiple cities prompt a city-picker step.
- A `hasOnboarded` flag (persisted to `AsyncStorage`) gates the root navigator — onboarding only ever runs once per install. `RootNavigator` resolves to `Onboarding → Auth → App` in that order.
- The in-app `CitySwitcher` (reachable later from Home) now scopes its city list to the onboarded country, so a Nigeria-based customer isn't shown Madrid by default.
- Added `onboarding.selectCountryPrompt` / `selectCityPrompt` strings to all 4 locales — re-verified key-complete (42/42 keys match across en/es/fr/yo).
- Both `customer-app` and `technician-app` re-type-checked with zero errors after this change, against the real reinstalled dependency tree.

### Phase 5 — Admin dashboard (`admin-dashboard/`)
A React 18 + TypeScript + Vite + Tailwind single-page app, **actually built to a production bundle** (not just type-checked) and smoke-tested by serving it and confirming HTTP 200:

- **Login** — admin-only (rejects non-ADMIN accounts client-side too), same JWT auth as the mobile apps with the identical refresh-queuing interceptor pattern.
- **Overview** — revenue, booking counts by status (bar chart via Recharts), active technician count, average rating; filterable by city.
- **Ops map** — live Leaflet map (OpenStreetMap tiles, no API key needed) showing technician positions (teal = available, gray = offline) and active booking pickups, auto-refreshing every 15s, scoped per city.
- **Cities & pricing** — add a city, view/edit per-vehicle-type pricing (base + per-km) for every active city, matching the multi-city architecture from Phase 1.
- **Quality control** — grid of completed jobs missing a before/after photo, photos shown inline, missing slots flagged.
- **Disputes** — resolve a disputed booking as completed or cancelled directly from the queue.
- Design: a deliberate token system (not Tailwind defaults) — ink/teal/rust/sand palette matching the mobile apps' brand colors, Sora for display type, Inter for body/data, IBM Plex Mono with tabular numerals for stats.
- **Build verification caught two real bugs**: a CSS `@import`-after-`@tailwind` ordering violation (fixed by reordering), and an unbundled 765KB main chunk (fixed with manual code-splitting for Leaflet and Recharts, dropping the main bundle to 94KB).

## Setup instructions

```bash
# Backend
cd backend && cp .env.example .env && npm install && npx prisma migrate dev --name init && npm run dev

# AI routing service
cd ai-routing-service && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Mobile apps (run from the mobile/ workspace root so @zerodrop/shared links correctly)
cd mobile && npm install
cd customer-app && npm start
cd ../technician-app && npm start

# Admin dashboard
cd admin-dashboard && cp .env.example .env && npm install && npm run dev   # http://localhost:5173
```

Or run the backend + AI service together:

```bash
docker compose up --build
```

### Trying the full flow
1. Run the backend, AI service, both mobile apps, and the admin dashboard.
2. Open the admin dashboard, log in with an ADMIN account, add a city and set its pricing.
3. Open the customer app — it now opens on the country picker first, then (if the country has cities) a city picker, then proceeds to login/register with the language and city already set.
4. Register a TECHNICIAN in the technician app (same country-first onboarding), toggle availability.
5. Book a service as the customer; watch it appear live on the admin Ops map.
6. Progress the job through the technician app; review photo coverage in the dashboard's Quality control page; if a booking gets disputed, resolve it from the Disputes page.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| **1** | DB schema, backend skeleton, auth, i18n, city module, Docker/Nginx | ✅ Done |
| **2** | Full booking lifecycle, technician assignment fallback, Stripe payments + webhooks, S3 photo upload, admin analytics | ✅ Done |
| **3** | AI routing microservice: technician assignment, OR-Tools route optimization, demand prediction — tested and live-verified | ✅ Done |
| **4** | Customer + technician React Native apps — type-checked end-to-end against real dependencies | ✅ Done |
| **4.5** | Country-first onboarding (country → language + city) on both mobile apps | ✅ Done |
| **5** | Admin dashboard — ops map, city/pricing management, quality control, disputes — production build verified | ✅ Done |
| **6** | CI/CD (GitHub Actions), production deployment guide, Swagger/OpenAPI docs, end-to-end test suite | Next |

Tell me which phase to build next.




