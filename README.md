# SafePlate Boston

**Is this restaurant safe to eat at? Check in one tap.**

The City of Boston inspects every restaurant, café, food truck and market, and publishes the results,
but almost nobody looks them up before grabbing lunch. SafePlate turns those public records into an app
where you can:
- see what's safe near you on a map;
- read any place's full inspection history in plain English;
- follow your regular spots and get an alert the day one fails.

CS 3200 Database Design project, Northeastern University. Team: Rafay Malik, Yaser Yusuf.

> Student project. Not affiliated with or endorsed by the City of Boston. Inspection data: City of Boston,
> [Analyze Boston](https://data.boston.gov/). The risk score is SafePlate's own estimate, not a City rating.

---

## What you can do

| Feature | Where in the app | What powers it |
|---|---|---|
| **Check where I am:** places near you on a map + photo list, nearest first | Nearby | `sp_nearby`: spatial distance + bounding box |
| **Risk score:** 0–100 estimate from violation severity, recency and repeat failures | every card, Restaurant page | `fn_risk_score` |
| **Follow + automatic alerts** when a place you follow fails or is closed | Following, bell badge | trigger `trg_inspection_after_insert` |
| **Violation-type filter:** find or exclude places cited for, say, pests in the last year | Search → Violations | `sp_search` (EXISTS / NOT EXISTS) |
| **Recovery tracking:** how long places take to pass again, who fails again | Insights, Restaurant timeline | `v_recovery`, `sp_recovery` |
| **Chain comparison:** every branch of a chain side by side | Restaurant → "Compare locations" | `sp_chain_comparison` |
| **Reviews vs inspections:** do well-reviewed places also pass? | Restaurant → Reviews, Insights | `sp_reviews_vs_inspections` |
| **Restaurant history:** search by name/street/neighborhood, full timeline | Search, Restaurant | `sp_search`, `sp_establishment_history` |
| **Help me choose:** answer two questions, watch the list re-rank | Home → Help me choose | client-side ranking over API results |
| **Admin demo:** record an inspection and watch the alert trigger fire | Admin (admin account) | `sp_admin_add_inspection` |

Plain-English explanations of every query, view, procedure and trigger are in
**[docs/QUERIES.md](docs/QUERIES.md)**.

## How it works

```
Analyze Boston CSVs ──► etl/load.py (Python + pandas) ──► MySQL 8 (tables, views, procedures, triggers)
                                                              │
React app (Vite) ◄── /api/v1 JSON ◄── Fastify API (Node + TypeScript), connects as a least-privilege user
```

- **Database (`db/`).** Handwritten SQL, no ORM:
  - 14 tables in 3NF, following the ER diagram from our proposal;
  - views and a stored function for derived values (latest result, risk score, recovery);
  - stored procedures for every screen;
  - triggers for alerts.
- **ETL (`etl/`).** Turns the City's flat file (907,582 rows, one per violation, no inspection ID) into
  11,325 places, 220,100 inspections and 834,474 violation records. It rebuilds inspections, assigns
  neighborhoods and cuisines, groups chains, and loads everything with parameterized batches. Re-running
  it is safe.
- **API (`backend/`).** Fastify routes that call the procedures. Request and response shapes are zod
  schemas shared with the frontend (`shared/`).
- **App (`frontend/`).** React 19 + Vite. Responsive for phone and desktop, keyboard and screen-reader
  accessible (WCAG 2.2 AA), light and dark themes.

## Run it locally

You need **Node.js 24+**, **MySQL 8.0+** (8.4 LTS recommended), **Python 3.12+** and **Git**.

1. **Install the code.**
   ```bash
   git clone <repo-url> safeplate-boston
   cd safeplate-boston
   npm install
   ```
2. **Download the data.**
   - From Analyze Boston, download the CSV of
     [Food Establishment Inspections](https://data.boston.gov/dataset/food-establishment-inspections) and save
     it as `data/raw/food_inspections.csv`.
   - Download the CSV of
     [Active Food Establishment Licenses](https://data.boston.gov/dataset/active-food-establishment-licenses) and
     save it as `data/raw/active_licenses.csv`.
   - These files are never committed.
3. **Create `.env` with random secrets.** Don't commit it.
   ```bash
   npm run setup:env
   ```
4. **Create the database and its two users.** You do this once, as MySQL root.
   ```bash
   npm run db:users          # writes db/setup/00_users.local.sql with the passwords from .env
   mysql -u root -p -e "source db/setup/00_users.local.sql"
   ```
   On Windows PowerShell, use the full path to mysql:
   `& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "source db/setup/00_users.local.sql"`.
   You can delete `00_users.local.sql` afterwards.
5. **Build the schema and load the data.** The load takes a few minutes.
   ```bash
   npm run db:reset                                   # tables, lookups, indexes, views, procedures, triggers
   python -m venv etl/.venv
   etl/.venv/Scripts/python -m pip install -r etl/requirements.txt    # macOS/Linux: etl/.venv/bin/python
   etl/.venv/Scripts/python -I etl/load.py
   npm run seed:admin                                 # admin account from SEED_ADMIN_* in .env
   ```
6. **Start the app.**
   ```bash
   npm run dev               # API on :3000 + app on :5173
   ```
   Open <http://localhost:5173>. Create an account to follow places and write reviews. Sign in with the
   `SEED_ADMIN_*` account from `.env` to use the Admin demo.
   The Admin demo writes a real row to your local database. To remove demo inspections, re-run
   `npm run db:reset` and the loader.

To try the interface without a database, run `npm run dev:mock`. It uses built-in sample data.

### Useful commands
| Command | What it does |
|---|---|
| `npm run dev` / `npm run dev:mock` | App + API / app only on sample data |
| `npm run db:reset` | Recreate every table (wipes data), then views, procedures, triggers |
| `npm run db:code` | Re-apply lookups, views, procedures, triggers only (keeps data) |
| `etl/.venv/Scripts/python -I etl/load.py [--dry-run]` | Load (or just clean and summarize) the City data |
| `npm run typecheck` · `npm run build` | TypeScript checks · production build |
| `npm run test:api` | API + security tests (uses the separate `safeplate_test` database) |
| `npm run test:a11y` | Browser tests with axe accessibility checks, desktop + phone (sample data) |
| `npm run test:e2e` | With `npm run dev` running: every screen on the real data + sign up, follow, review, delete account |
| `npm run licenses` | Regenerate the third-party license list |

## Project map
| Path | What's there |
|---|---|
| `db/setup/` | `00_users.sql`: databases + least-privilege MySQL users (run once as root) |
| `db/schema/` | `01_tables` · `02_lookups` · `03_indexes` · `04_views` · `05_procedures` · `06_triggers` |
| `db/queries/` | 13 showcase queries for the report (window functions, spatial, CTEs, …) |
| `etl/` | `load.py` + the mapping files it reads (ZIP → neighborhood, cuisine keywords, violation categories, chain merges) |
| `backend/` | Fastify API: routes, sessions, CSRF, rate limits, tests |
| `shared/` | zod schemas + types for every API request and response |
| `frontend/` | React app: `src/screens/` (one folder per screen), `src/ui/` (components), `src/data/` (API client + sample data) |
| `docs/` | [QUERIES](docs/QUERIES.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [SECURITY](docs/SECURITY.md) · [ACCESSIBILITY](docs/ACCESSIBILITY.md) · [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) · [DECISIONS](docs/DECISIONS.md) · [PLAN](docs/PLAN.md) |
| `design-lab/` | Design explorations used to pick the look (not part of the app) |

## Security and privacy, briefly
- **Passwords:** bcrypt (cost 12), 12–72 bytes; login errors never say which part was wrong.
- **Sessions:** server-side, and the database stores only a hash of the cookie token. HttpOnly +
  SameSite cookies, a CSRF token on every change, and rate limits on sign-in.
- **SQL:** parameterized only. The API's MySQL user can't change the schema.
- **Location:** your location is used for one request and never stored or logged.
- **Your data:** deleting your account removes your follows, alerts and reviews.

Details: [docs/SECURITY.md](docs/SECURITY.md).

## Data and credits
- **Inspections and licenses:** City of Boston, Analyze Boston, released under the Open Data Commons
  Public Domain Dedication and License (PDDL). The City data has no photos. Pictures in the app are
  licensed stock images of dishes, never of the actual restaurant ([docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md)).
- **Map:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Fonts and icons:** Geologica and SUSE Mono (SIL Open Font License), Tabler Icons (MIT).
- **Packages:** every dependency's license is in
  [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md).
