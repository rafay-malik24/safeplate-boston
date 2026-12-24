<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/safeplate-logo-dark.png">
    <img src="docs/images/safeplate-logo.png" alt="SafePlate" width="314">
  </picture>
</p>

<p align="center">Check a Boston restaurant's City inspection record before you eat there.</p>

> Student project, not affiliated with or endorsed by the City of Boston. Inspection data: City of Boston,
> [Analyze Boston](https://data.boston.gov/). The risk score is SafePlate's own estimate, not a City rating.

Started as a CS 3200 Database Design project at Northeastern University (Rafay Malik, Yaser Yusuf). The course
version, with its MySQL schema, stored procedures and C4 diagrams, is preserved at the git tag
[`course-final`](../../tree/course-final). Since December 2026 SafePlate runs on Cloudflare for real users.

The City of Boston inspects every restaurant, café, food truck and market, and publishes the results, but almost
nobody looks them up before grabbing lunch. SafePlate turns those public records into an app where you can see
what's near you on a map, read any place's inspection history in plain English, and follow your regular spots to
get an alert when one fails.

[Features](#features) · [How it works](#how-it-works) · [Database](#database) · [Run it locally](#run-it-locally) ·
[Project map](#project-map) · [Security and privacy](#security-and-privacy) · [Data and credits](#data-and-credits)

---

## Features

The screenshots come from the app running on the real City data, with results as of Nov 2, 2026.

### Home

Home starts from the area you picked (Fenway, near Northeastern, by default). It has cuisine shortcuts, the newest
City results nearby, and Help me choose: four quick questions that re-rank the kitchens near you as you answer.

![Home screen: cuisine shortcuts, filter chips, the Help me choose banner and recently inspected places near Fenway](docs/images/screens/home.webp)

### Nearby

Places within ¼, ½ or 1 mile on a map (Google Maps, or OpenStreetMap without a key), with a dashed ring showing the
search radius and a list beside it that gives the same information in words, nearest first. You can filter by the
latest result: Pass, Fail or Closed.

![Nearby screen: a list of places within half a mile on the left, a map with pass and fail pins on the right](docs/images/screens/nearby.webp)

### Search

Search by name, street, neighborhood or cuisine, then narrow the results by latest result, risk, neighborhood,
cuisine, inspection date or violation type (for example, places cited for pests). Suggestions appear while you type,
and a typo still finds the place.

<table>
  <tr>
    <td width="50%"><img src="docs/images/screens/search-pizza.webp" alt="Search results for pizza: 161 kitchens with their latest result and risk"></td>
    <td width="50%"><img src="docs/images/screens/search-suggest.webp" alt="Suggestions while typing burg: matching places with their latest result, and the Burgers cuisine"></td>
  </tr>
  <tr>
    <td>Results for "pizza"</td>
    <td>Suggestions while typing "burg"</td>
  </tr>
</table>

### Restaurant page

Each place shows its latest City result, SafePlate's risk estimate (0 to 100, lower is better) and every inspection on
a timeline, with each violation in plain English. The page also compares the place with its neighborhood and with
Boston, lists kitchens nearby, and has reviews.

<table>
  <tr>
    <td width="50%"><img src="docs/images/screens/restaurant.webp" alt="Restaurant page: name, address, latest City result and a risk estimate of 27 out of 100, Low"></td>
    <td width="50%"><img src="docs/images/screens/restaurant-inspections.webp" alt="The Inspections section: a timeline of visits by date with the selected visit's result and violations"></td>
  </tr>
  <tr>
    <td>Latest result and risk estimate</td>
    <td>The inspection timeline</td>
  </tr>
</table>

### Chain comparison

On a chain location, every branch of the chain is listed side by side, lowest risk estimate first, so you can see
how one Starbucks compares with the other 31 in Boston.

![Compare with other Starbucks locations: branches ranked by risk estimate, with this location marked](docs/images/screens/chain-compare.webp)

### Choose an area

Pick any Boston neighborhood, or Your location, and distances and walk times are measured from there. Your location
is asked for once and never stored.

![Choose an area: Your location and every Boston neighborhood in large type](docs/images/screens/area.webp)

### Insights

Numbers for all of Boston or one neighborhood over the last 12 months: how many inspections passed, results month by
month, the most common violations, neighborhoods side by side, how long places take to pass again after a fail, and
whether well-reviewed places also pass.

![Boston-wide insights: 12,393 inspections, 52% passed, a monthly chart and how inspections ended](docs/images/screens/insights.webp)

### Following and alerts

Follow the places you go to. When the City posts a Fail or Closed result for one of them, a database trigger creates
an alert, which shows up in Following and on the bell. The screenshot is from a new test account, so it has no
alerts yet.

![Following screen: an empty alerts list and two followed places with their latest result and risk](docs/images/screens/following.webp)

### Accounts

Searching, the map and every result are open to everyone. An account lets you follow places and write reviews. You
sign in with your Google account, and the first sign-in creates it; SafePlate never sees a password. Deleting the
account removes your follows, alerts and reviews.

![Sign in screen with email and password fields, next to a short list of what an account is for](docs/images/screens/sign-in.webp)

### Admin demo

An admin account can record an inspection for a place and see how many alerts the trigger created. This writes a
real row to your local database; [Run it locally](#run-it-locally) says how to reset it.

### On a phone

Every screen is laid out for phones as well: a bottom tab bar, and on Nearby the map with the list in a sheet below it.

<table>
  <tr>
    <td width="33%"><img src="docs/images/screens/phone-home.webp" alt="Home on a phone"></td>
    <td width="33%"><img src="docs/images/screens/phone-nearby.webp" alt="Nearby on a phone: the map above a sheet with the list"></td>
    <td width="33%"><img src="docs/images/screens/phone-restaurant.webp" alt="A restaurant page on a phone: latest result, risk and the Follow button"></td>
  </tr>
  <tr>
    <td>Home</td>
    <td>Nearby</td>
    <td>Restaurant page</td>
  </tr>
</table>

The app works with a keyboard and a screen reader (WCAG 2.2 AA, checked with axe in the browser tests), and has light
and dark themes.

## How it works

```mermaid
flowchart LR
    csv[/"City CSV files<br/>Analyze Boston"/] --> etl["ETL<br/>Python + pandas"]
    etl -->|"SQLite build"| build["d1-build<br/>derive + snapshots"]
    build -->|"SQL import"| d1[("Cloudflare D1<br/>SQLite")]
    d1 --> worker["Worker<br/>Hono + TypeScript"]
    worker -->|"JSON /api/v1"| app["Web app<br/>React, in the browser"]
    worker -.->|"static files"| app
    google(["Google<br/>sign-in + Maps"]) -.-> app
```

One Cloudflare Worker does everything on the server side. It serves the built React app as static files (free;
no code runs for them) and answers `/api/v1` from a D1 database. Google handles sign-in, and the Nearby map is Google
Maps when a key is configured (OpenStreetMap otherwise).

- **Data (`etl/`, `worker/scripts/d1-build.ts`, `d1/`).** The ETL turns the City's flat file (907,582 rows, one per
  violation, no inspection ID) into 11,325 places, 220,100 inspections and 834,474 violation records, written to a
  SQLite file with the D1 schema. The build step then stores each place's derived values (latest result, risk score,
  recent results, search keys) and precomputes the data-wide answers (city and neighborhood insights, recovery
  tables) as JSON snapshots, so the live site reads a few rows per request. Values match the MySQL version exactly.
- **API (`worker/`).** Hono routes registered from the shared route table. Search, suggestions and Nearby run on an
  in-memory catalog of the ~4,100 active places, refreshed every 10 minutes per Worker instance.
- **Contract (`shared/`).** zod schemas for every request and response, used by the Worker and the app.
- **App (`frontend/`).** React 19 + Vite. Responsive for phone and desktop.

### A search, end to end

```mermaid
sequenceDiagram
    autonumber
    actor Diner
    participant App as Web app
    participant W as Worker
    participant DB as D1
    Diner->>App: searches "pizza"
    App->>W: GET /api/v1/establishments/search?q=pizza
    Note over W: security headers, rate limit,<br/>zod checks the query
    W->>DB: (first request in 10 min only)<br/>load the active-place catalog
    Note over W: match, rank, filter and page<br/>in memory, then read the page's<br/>cards in one query
    W-->>App: 200 JSON: items, total, facets
    Note over App: parsed with the same zod schema
    App-->>Diner: result cards with the latest result and risk
```

### Key design decisions

The reasoning is in the [decision records](docs/decisions/architecture/) and the dated [decision log](docs/DECISIONS.md).

| Decision | Why |
|---|---|
| **Cloudflare Workers + D1** (2026-12) | One deployable unit, no server to run, static files free. D1 is SQLite, so the course schema carried over almost table for table. |
| **Derived values stored per data load** | D1 bills by rows read. Computing the latest result or risk score on every request would read thousands of rows; storing them once per load reads one. Every window is still measured from the data's "as of" date. |
| **Alerts come from a database trigger** | Any new failed inspection alerts its followers, whichever path inserted it. Loading history switches the trigger off (`SETTING disable_alerts`). |
| **Sign in with Google only** | No passwords to store or leak. PKCE, signed state and nonce, and checked ID-token claims; accounts keyed by Google's `sub`. |
| **One shared contract for every request and response** ([ADR-003](docs/decisions/architecture/ADR-003-workspaces-shared-zod.md)) | The app and API can't drift apart, and the app's sample data follows it too. |
| **Server-side sessions instead of JWTs** | Revocable (sign out, delete account). The cookie is HttpOnly and the database keeps only its SHA-256 hash. |
| **Guards against a surprise bill** | Rate limits, a CPU cap, cheap reads, and a spend guard that takes the site offline at a set budget ([docs/DEPLOY.md](docs/DEPLOY.md)). The Google Maps key is restricted and capped. |
| **A responsive web app, not a native one** ([ADR-004](docs/decisions/architecture/ADR-004-responsive-web-pwa.md)) | One codebase for phones and desktops. |
| **Privacy and fairness by design** | Your location is used for one request and never stored or logged. Pictures are illustrative stock photos, never a restaurant's own, so nothing beside a failed inspection looks like a brand's statement. |

## Database

The D1 schema is plain SQL in [`d1/schema.sql`](d1/schema.sql) (SQLite `STRICT` tables, foreign keys, checks,
indexes and the alert trigger) with lookups in [`d1/lookups.sql`](d1/lookups.sql).

- **City data:** `NEIGHBORHOOD`, `CHAIN`, `RESULT_TYPE`, `VIOLATION_CATEGORY`, `VIOLATION_TYPE`, `ESTABLISHMENT`,
  `INSPECTION`, `INSPECTION_VIOLATION`. `ESTABLISHMENT` also carries the derived values written by
  `worker/src/data/derive.ts` (latest decisive result, its counts, the newest five results, the risk score, cited
  categories, search keys).
- **People:** `APP_USER` (Google `sub`, name, e-mail, role), `USER_SESSION` (SHA-256 of the cookie token),
  `FOLLOW`, `ALERT`, `REVIEW`. Deleting a user cascades to all of them.
- **Bookkeeping:** `DATA_LOAD` (when, and the data's "as of" date), `SNAPSHOT` (precomputed JSON answers), `SETTING`
  (trigger switch, kill-switch flag).

The risk score is `min(100, round(100·(1 − e^(−(points + repeat)/40))))` over the last 24 months of decisive visits,
weighted by severity and recency, plus 12 points for two or more fails. The course version's views, procedures and
query write-ups ([docs/QUERIES.md](docs/QUERIES.md)) are at the `course-final` tag.

## Run it locally

You need **Node.js 24+**, **Python 3.12+** and **Git**. No database server: D1 runs locally inside Wrangler.

1. **Install the code.**
   ```bash
   git clone https://github.com/rafay-malik24/safeplate-boston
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
3. **Build the data and load the local D1.** About a minute.
   ```bash
   python -m venv etl/.venv
   etl/.venv/Scripts/python -m pip install -r etl/requirements.txt    # macOS/Linux: etl/.venv/bin/python
   npm run d1:build          # ETL → data/build/safeplate.sqlite → derived values, snapshots → d1-data.sql
   npm run d1:local          # schema + lookups + data into the local D1 (.wrangler/)
   ```
4. **Local settings.** Copy `worker/.dev.vars.example` to `worker/.dev.vars` and fill in `SESSION_SECRET`. With
   `DEV_LOGIN=1` you can sign in at `http://localhost:5173/api/v1/auth/dev?email=you@example.com` without Google;
   the e-mail in `ADMIN_EMAILS` gets the Admin demo. Optional: `VITE_GOOGLE_MAPS_API_KEY` in `frontend/.env.local`
   for the Google map.
5. **Start the app.**
   ```bash
   npm run dev               # the Worker on :8787 + the app on :5173
   ```
   Open <http://localhost:5173>.

To try the interface without any data, run `npm run dev:mock`. It uses built-in sample data. Deploying to
Cloudflare: [docs/DEPLOY.md](docs/DEPLOY.md).

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` / `npm run dev:mock` | App + Worker on the local D1 / app only on sample data |
| `npm run d1:build` · `npm run d1:local` | Build the data from the City CSVs · load it into the local D1 |
| `npm run d1:refresh` | Update the live data from newly downloaded CSVs, keeping every account, follow and review (`-- --dry-run` to preview; [docs/DEPLOY.md](docs/DEPLOY.md#refreshing-the-city-data)) |
| `npm run typecheck` · `npm run build` | TypeScript checks · production build |
| `npm run test:api` | Worker API + security tests (a throwaway local D1) |
| `npm run test:a11y` | Browser tests with axe accessibility checks, desktop + phone (sample data) |
| `npm run test:e2e` | With `npm run dev` running: every screen on the real data + sign in, follow, review, delete account |
| `npm run deploy` | Build the app and deploy the Worker ([docs/DEPLOY.md](docs/DEPLOY.md)) |
| `npm run licenses` | Regenerate the third-party license list |

## Project map

| Path | What's there |
|---|---|
| `d1/` | `schema.sql` (tables, indexes, the alert trigger) · `lookups.sql` |
| `etl/` | `load.py` + the mapping files it reads (ZIP → neighborhood, cuisine keywords, violation categories, chain merges) |
| `worker/` | The Cloudflare Worker: `src/` (Hono app, routes, sessions, Google sign-in, spend guard), `scripts/d1-build.ts`, `test/`, `wrangler.jsonc` |
| `shared/` | zod schemas + the route table for every API request and response |
| `frontend/` | React app: `src/screens/` (one folder per screen), `src/ui/` (components), `src/data/` (API client + sample data) |
| `scripts/` | Dev launcher, license list; `docs-images/` renders the README images |
| `docs/` | [DEPLOY](docs/DEPLOY.md) · [SECURITY](docs/SECURITY.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [ACCESSIBILITY](docs/ACCESSIBILITY.md) · [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) · [DECISIONS](docs/DECISIONS.md) · [PLAN](docs/PLAN.md) |
| `docs/images/` | Logo and screenshots used in this README (the C4 diagrams describe the course version) |

The effects lab and the design research are archived on the `archive/effects-lab` branch.

## Security and privacy

- **Sign-in:** Google only; SafePlate never sees a password. PKCE, signed state and nonce, checked ID-token claims.
- **Sessions:** server-side, and the database stores only a hash of the cookie token. HttpOnly + SameSite cookies,
  a CSRF token and an Origin check on every change, rate limits on sign-in and writes.
- **SQL:** bound parameters only.
- **Headers:** strict Content Security Policy on the pages and the API.
- **Cost:** rate limits, a CPU cap and a spend guard that takes the site offline at a set budget.
- **Location:** your location is used for one request and never stored or logged.
- **Your data:** deleting your account removes your follows, alerts and reviews.

Details: [docs/SECURITY.md](docs/SECURITY.md).

## Data and credits

- **Inspections and licenses:** City of Boston, Analyze Boston, released under the Open Data Commons
  Public Domain Dedication and License (PDDL). The City data has no photos. Pictures in the app are
  licensed stock images of dishes, never of the actual restaurant ([docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md)).
- **Map:** Google Maps (when a key is configured), otherwise © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Fonts and icons:** Geologica and SUSE Mono (SIL Open Font License), Tabler Icons (MIT). The logo's wordmark is
  set in Geologica.
- **Packages:** every dependency's license is in
  [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md).
