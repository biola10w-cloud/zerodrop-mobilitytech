# ZeroDrop MobilityTech

Clean-mobility platform for waterless, AI-routed car care across multiple cities. Monorepo containing the backend API, AI routing microservice, customer + technician mobile apps, and the operations admin dashboard.

See **[docs/README.md](docs/README.md)** for the full build log, architecture diagram, setup instructions, and phase-by-phase breakdown of what's implemented and verified.

## Structure

| Path | What it is |
|---|---|
| `backend/` | Node.js/Express/Prisma API — auth, bookings, payments, admin |
| `ai-routing-service/` | Python/FastAPI + OR-Tools — technician assignment, route optimization, demand prediction |
| `mobile/` | npm-workspaces monorepo — `shared/`, `customer-app/`, `technician-app/` (React Native/Expo) |
| `admin-dashboard/` | React/Vite/Tailwind ops dashboard |
| `deployment/` | Nginx config |
| `docker-compose.yml` | Backend + Postgres + AI service + Nginx, wired together |
| `.github/workflows/` | CI for each sub-project |

## Quick start

```bash
docker compose up --build
```

Or run each piece individually — see [docs/README.md](docs/README.md#setup-instructions) for full instructions per sub-project.

## CI

Each sub-project has its own GitHub Actions workflow that only runs when files under its path change:

- `backend-ci.yml` — Jest suite against a real Postgres service container
- `ai-routing-ci.yml` — pytest suite + live boot/curl smoke test
- `mobile-ci.yml` — TypeScript typecheck across the shared package and both apps
- `admin-dashboard-ci.yml` — TypeScript typecheck + production Vite build
