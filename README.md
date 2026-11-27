# SafePlate Boston

Restaurant inspection tracker built on the City of Boston's
[Food Establishment Inspections](https://data.boston.gov/dataset/food-establishment-inspections)
and [Active Food Establishment Licenses](https://data.boston.gov/dataset/active-food-establishment-licenses)
datasets (Analyze Boston). CS 3200 Database Design group project, Northeastern University
(Rafay Malik, Yaser Yusuf). Responsive web app, installable on phones as a PWA.

> Student project. Not affiliated with or endorsed by the City of Boston.

## Status
Phase 1: repo, docs, design research, and the **Style Lab** (design picker). The database, ETL,
and API come in Phases 3–4. See [docs/PLAN.md](docs/PLAN.md).

## Prerequisites
- Node.js 24 LTS or newer (`node -v`); npm 11+. With nvm: `nvm use` (reads `.nvmrc`).
- Git.
- Later phases: MySQL 8.4 LTS (8.0+ works), Python 3.12+.

## Setup (Phase 1)
```bash
git clone <repo-url> safeplate-boston
cd safeplate-boston
npm install                   # installs all workspaces (shared, backend, frontend)
npm run dev                   # Vite dev server
```
Open http://localhost:5173/style-lab.

To view on your phone on the same Wi-Fi: `npm run dev:lan` and open the "Network" URL Vite prints.

### Useful commands
| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript checks for shared/ and frontend/ |
| `npm run build` | Typecheck + production build of the frontend |
| `npm run test:a11y` | axe-core checks of the Style Lab and every preview, desktop + mobile (first run: `npx playwright install chromium`) |
| `npm run test:contrast -w @safeplate/frontend` | WCAG contrast + color-blindness gate for all palettes |
| `npm run licenses` | Regenerates docs/THIRD_PARTY_LICENSES.md |
| `npm run audit:prod` | `npm audit --omit=dev` |

## Environment (Phase 3+)
Copy `.env.example` to `.env` and fill it in. Never commit `.env`.
Generate each secret (COOKIE_SECRET, passwords) with:
```bash
openssl rand -base64 32
```
Database users are created by `db/setup/00_users.sql`, run once as MySQL root by a teammate:
`mysql -u root -p < db/setup/00_users.sql` (you'll be prompted for the root password).

## Data
Download both CSVs from Analyze Boston into `data/raw/` (gitignored; never committed).
The ETL in `etl/` (Phase 3) loads them into MySQL.

## Repo map
| Path | Contents |
|---|---|
| `shared/` | zod schemas + TypeScript types for every API request/response |
| `frontend/` | React app (Style Lab now; real screens in Phase 5) |
| `backend/` | Fastify API (Phase 4) |
| `etl/` | Python + pandas loader (Phase 3) |
| `db/` | Handwritten SQL: setup, schema (01–06), showcase queries |
| `docs/` | Architecture, security, accessibility, decisions, plan, research |
| `research/` | Design-research scripts (outputs are local only) |

## Credits
- Data: City of Boston, Analyze Boston.
- Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Fonts: SIL Open Font License via Fontsource. Icons: Lucide (ISC).
- Full dependency licenses: [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md).
- Design inspiration sources are credited in [docs/DESIGN_RESEARCH.md](docs/DESIGN_RESEARCH.md).
