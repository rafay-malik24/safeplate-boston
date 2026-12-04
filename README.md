<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/safeplate-logo-dark.png">
    <img src="docs/images/safeplate-logo.png" alt="SafePlate" width="314">
  </picture>
</p>

<p align="center">Check a Boston restaurant's City inspection record before you eat there.</p>

> Student project, not affiliated with or endorsed by the City of Boston. Inspection data: City of Boston,
> [Analyze Boston](https://data.boston.gov/). The risk score is SafePlate's own estimate, not a City rating.

CS 3200 Database Design, Northeastern University. Team: Rafay Malik, Yaser Yusuf.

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

Places within ¼, ½ or 1 mile on an OpenStreetMap map, with a list beside it that gives the same information in
words, nearest first. You can filter by the latest result: Pass, Fail or Closed. The distances are measured in MySQL.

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

Searching, the map and every result are open to everyone. An account (email and password) lets you follow places and
write reviews. Deleting the account removes your follows, alerts and reviews.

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
    etl -->|"upserts"| db[("MySQL 8<br/>tables, views,<br/>procedures, triggers")]
    db -->|"result sets"| api["API<br/>Fastify + TypeScript"]
    api -->|"JSON"| app["Web app<br/>React, in the browser"]
```

Arrows show which way the data moves. The ETL loads the City's files into MySQL. The API calls stored procedures as
a least-privilege MySQL user, and the app gets JSON.

- **Database (`db/`).** Plain SQL files, no ORM:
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
- **App (`frontend/`).** React 19 + Vite. Responsive for phone and desktop.

The diagrams below follow the [C4 model](https://c4model.com/): the system in its surroundings, then its containers,
then the parts of the API.

### System context

Diners look places up and follow them. An admin records a demo inspection. SafePlate loads the City's two CSV files
with its ETL, the browser loads map tiles from OpenStreetMap, and the browser's geolocation is used only when someone
picks Your location.

![C4 system context: Diner and Admin use SafePlate Boston, which reads City of Boston open data and uses OpenStreetMap tiles and browser geolocation](docs/images/c1-context.png)

### Containers

The web app talks only to the API, as JSON over `/api/v1` with a session cookie and a CSRF token. The API talks only
to MySQL, as the `safeplate_app` user, which can read and write rows and call procedures but can't change the schema.
The ETL is the one writer of City data and uses a separate `safeplate_migrator` user. Both sides of the API share one
contract: the zod schemas and route table in `shared/`.

![C4 containers: Web App, API, Database, ETL and Shared contract inside SafePlate Boston, with OpenStreetMap, Browser Geolocation and Analyze Boston outside](docs/images/c2-containers.png)

### API components

Every request goes through the same pipeline: Helmet headers and CSP, rate limits, the session lookup, and a CSRF
token plus Origin check on anything that changes data. `route.ts` registers each route from the shared route table
with its zod schemas, so a request or response that doesn't match the contract is rejected. The plugins call stored
procedures through `db/pool.ts`, by name from the whitelist in `db/queries.ts`, and `db/map.ts` turns the rows into
the shared types. Public, data-wide answers are cached in memory for 10 minutes. Logs never contain passwords,
cookies, tokens or locations.

![C4 components of the API: HTTP pipeline, route registration, seven plugins, logging, cache, row mapping, the mysql2 pool and the SQL text, connected to the MySQL database](docs/images/c3-api-components.png)

### A search, end to end

One request through every layer. The API validates the input and maps the output; the matching, filtering, ranking
and paging all happen inside `sp_search`.

```mermaid
sequenceDiagram
    autonumber
    actor Diner
    participant App as Web app
    participant API as API
    participant DB as MySQL
    Diner->>App: searches "pizza"
    App->>API: GET /api/v1/establishments/search<br/>?q=pizza
    Note over API: Helmet headers, rate limit,<br/>zod checks the query.<br/>A GET needs no session or CSRF token.
    API->>DB: CALL sp_search(...) with<br/>14 bound values, as safeplate_app
    Note over DB: clamps the inputs, splits the words,<br/>flags each filter per place,<br/>puts one page in tmp_page, then<br/>sp_emit_cards() reads the cards
    DB-->>API: 7 result sets: total, cards,<br/>recent results, 4 facet counts
    Note over API: db/map.ts maps the rows to<br/>the shared types, zod serializes<br/>the SearchResponse
    API-->>App: 200 JSON: items, total,<br/>facets, similar
    Note over App: http.ts parses it with<br/>the same zod schema
    App-->>Diner: result cards with the<br/>latest result and risk
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the other diagrams. They show the deployment view
([4.1](docs/ARCHITECTURE.md#41-overview)), the ETL steps ([4.3](docs/ARCHITECTURE.md#43-data-and-etl-phase-3)), a failed
inspection turning into alerts ([4.4](docs/ARCHITECTURE.md#44-views-procedures-triggers-phase-3)) and sign-in with a
session and CSRF token ([4.8](docs/ARCHITECTURE.md#48-security)).

The C4 images are rendered from HTML sources in `docs/images/src/` by `node scripts/docs-images/render-diagrams.mjs`.
The other diagrams are Mermaid blocks in the Markdown itself, which GitHub draws from the text.

### Key design decisions

The full reasoning for each one is in the [architecture decision records](docs/decisions/architecture/) and the
dated [decision log](docs/DECISIONS.md).

| Decision | Why |
|---|---|
| **All data logic in MySQL itself**, as plain SQL files: tables, views, stored procedures and triggers, with no ORM ([ADR-002](docs/decisions/architecture/ADR-002-handwritten-sql.md)) | The SQL is the graded part of the course, and keeping every computation in one reviewable place means the API never re-implements it. |
| **Derived values are computed when read, not stored**: latest result, risk score, recovery time | Stored copies go stale. Every time window is measured from the data's "as of" date, so scores don't drift between data loads. |
| **Alerts come from a database trigger** | Any new failed inspection alerts its followers, whichever path inserted it. The loader turns the trigger off (`@disable_alerts`) so loading 20 years of history doesn't flood anyone's inbox. |
| **TypeScript + Fastify instead of Flask** ([ADR-001](docs/decisions/architecture/ADR-001-typescript-fastify.md)) | One language across the app, the API and their shared types. Fastify's per-area plugins and schema validation fit the route table. |
| **One shared contract for every request and response** ([ADR-003](docs/decisions/architecture/ADR-003-workspaces-shared-zod.md)) | The app and API can't drift apart. The app's built-in sample data follows the same contract, so the screens were built before the API existed. |
| **Server-side sessions instead of JWTs** | Sessions can be revoked (sign out, delete account). The browser only holds an HttpOnly cookie, and the database stores only a SHA-256 hash of it. |
| **Two MySQL accounts with least privilege** | The API's account can read and write rows and call procedures, but it can't change the schema. Only the loader's account can. |
| **A responsive web app, not a native one** ([ADR-004](docs/decisions/architecture/ADR-004-responsive-web-pwa.md)) | One codebase for phones and desktops. Installing it on a phone (PWA) is planned. |
| **Privacy and fairness by design** | Your location is used for one request and never stored or logged. Pictures are illustrative stock photos, never a restaurant's own photo or logo, so nothing beside a failed inspection looks like a brand's statement. |
| **Tuned queries on the real data** | Recovery tracking uses indexed `LATERAL` lookups instead of a window over all 220,000 inspections (about 20 s down to 1 s). The risk formula lives in one set-based view. Both stories are in [docs/QUERIES.md](docs/QUERIES.md). |

## Database

All database logic is plain SQL in `db/schema/`: tables, constraints, indexes, views, stored procedures and
triggers. The API never recomputes in TypeScript what a view or procedure computes.

### Tables and keys

All 14 tables, with their keys and main columns.

```mermaid
erDiagram
    NEIGHBORHOOD |o..o{ ESTABLISHMENT : contains
    CHAIN |o..o{ ESTABLISHMENT : groups
    ESTABLISHMENT ||..o{ INSPECTION : "is inspected in"
    RESULT_TYPE ||..o{ INSPECTION : classifies
    ESTABLISHMENT ||--o{ FOLLOW : "is followed in"
    ESTABLISHMENT ||..o{ REVIEW : "is reviewed in"
    INSPECTION ||..o{ INSPECTION_VIOLATION : cites
    INSPECTION ||..o{ ALERT : raises
    INSPECTION_VIOLATION }o..|| VIOLATION_TYPE : "is of type"
    VIOLATION_TYPE }o..|| VIOLATION_CATEGORY : "belongs to"
    FOLLOW }o--|| APP_USER : "made by"
    REVIEW }o..|| APP_USER : "written by"
    ALERT }o..|| APP_USER : "sent to"
    APP_USER ||..o{ USER_SESSION : "signs in with"

    NEIGHBORHOOD {
        int neighborhood_id PK
        varchar name UK
    }
    CHAIN {
        int chain_id PK
        varchar chain_name UK
    }
    RESULT_TYPE {
        varchar result_code PK
        varchar description
        enum category
        bool is_failure
    }
    ESTABLISHMENT {
        varchar license_no PK
        varchar business_name
        varchar address
        decimal latitude
        decimal longitude
        varchar license_status
        int neighborhood_id FK
        int chain_id FK
        varchar cuisine_group
    }
    INSPECTION {
        int inspection_id PK
        varchar license_no FK,UK
        varchar result_code FK
        datetime inspected_at UK
    }
    FOLLOW {
        int user_id PK,FK
        varchar license_no PK,FK
        datetime followed_at
    }
    REVIEW {
        int review_id PK
        int user_id FK,UK
        varchar license_no FK,UK
        tinyint rating
        text body
    }
    INSPECTION_VIOLATION {
        int inspection_violation_id PK
        int inspection_id FK
        varchar violation_code FK
        enum status
    }
    ALERT {
        int alert_id PK
        int user_id FK,UK
        int inspection_id FK,UK
        datetime created_at
        bool is_read
    }
    VIOLATION_TYPE {
        varchar violation_code PK
        varchar description
        tinyint severity
        varchar category FK
    }
    APP_USER {
        int user_id PK
        varchar name
        varchar email UK
        char password_hash
        enum role
    }
    VIOLATION_CATEGORY {
        varchar category_slug PK
        varchar label
    }
    USER_SESSION {
        binary token_hash PK
        int user_id FK
        datetime last_seen_at
        datetime expires_at
    }
    DATA_LOAD {
        int load_id PK
        datetime loaded_at
        date as_of_date
    }
```

**How to read it.**
- **Line ends (crow's foot):** `||` is exactly one, `|o` zero or one, `o{` zero or more. The ring on the NEIGHBORHOOD and
  CHAIN ends means those two foreign keys are nullable, so a place can have no neighborhood or chain.
- **Line style:** a solid line is an identifying relationship. FOLLOW's two foreign keys are also its primary key.
  A dashed line is an ordinary foreign key.
- **UK:** two UK columns in one table form one composite unique key. That gives one inspection per place per
  timestamp, one alert per user per inspection and one review per user per place.
- **Infrastructure tables:** USER_SESSION and DATA_LOAD are outside the proposal's ER diagram. DATA_LOAD's newest
  `as_of_date` anchors every time window.

Every column and CHECK constraint is in `db/schema/01_tables.sql` and listed in
[docs/ARCHITECTURE.md 4.2](docs/ARCHITECTURE.md#42-schema-from-our-er-diagram).

**What a delete does.** Each foreign key has its own ON DELETE rule:
- Deleting a user cascades to their sessions, follows, alerts and reviews.
- Deleting a place cascades to its inspections (with their violations and alerts), follows and reviews.
- A neighborhood, result type, violation type or category that is still in use can't be deleted (RESTRICT).
- Deleting a chain sets its places' `chain_id` to NULL.

### Views, procedures and triggers

The views, procedures and triggers that sit around the tables, and what calls each of them:

![C4 components of the database: City data, App data and Infrastructure tables with their foreign keys, plus views, stored procedures, indexes and triggers](docs/images/c3-database.png)

| Feature | Where in the app | What powers it |
|---|---|---|
| Places near you, nearest first | Nearby, Home | `sp_nearby`: bounding box on the lat/lng index, then `ST_Distance_Sphere` |
| Risk estimate, 0–100, from violation severity, recency and repeat failures | every card, Restaurant page | `v_risk_score`, `fn_risk_score` |
| Search with filters and facet counts; suggestions while typing | Search, the search box | `sp_search` (EXISTS / NOT EXISTS for violation types), `sp_suggest` |
| Restaurant history: every inspection and violation | Restaurant page | `sp_establishment_detail`, `sp_establishment_history` |
| How a place compares with its neighborhood and Boston | Restaurant → Compare | `sp_risk_distribution` (medians with window functions) |
| Chain comparison: every branch side by side | Restaurant → Compare, chain page | `sp_chain_comparison` |
| Recovery: how long places take to pass again, who fails again | Insights | `v_recovery`, `sp_recovery` |
| Boston and neighborhood numbers | Insights | `sp_city_insights`, `sp_neighborhood_insights` |
| Reviews vs inspections: do well-reviewed places also pass? | Insights | `sp_reviews_vs_inspections` |
| Follow + automatic alerts when a followed place fails or is closed | Following, the bell | `sp_follows`, `sp_alerts`, trigger `trg_inspection_after_insert` |
| Admin demo: record an inspection and watch the alert trigger fire | Admin (admin account) | `sp_admin_add_inspection` |
| Help me choose: answer four questions, watch the list re-rank | Home → Help me choose | client-side ranking over API results |

Plain-English explanations of every table, view, procedure and trigger, with the SQL features each one shows, are in
**[docs/QUERIES.md](docs/QUERIES.md)**. The 13 standalone showcase queries in `db/queries/` run in MySQL Workbench.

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
| `node scripts/docs-images/render-logo.mjs` · `render-diagrams.mjs` | Re-render the README logo · the C4 diagrams |
| `node scripts/docs-images/screenshots.mjs [name …]` | With `npm run dev` running: retake the README screenshots |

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
| `scripts/` | Setup helpers (`.env`, MySQL users, schema reset, dev servers, licenses); `docs-images/` renders the README images |
| `docs/` | [QUERIES](docs/QUERIES.md) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [SECURITY](docs/SECURITY.md) · [ACCESSIBILITY](docs/ACCESSIBILITY.md) · [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) · [DECISIONS](docs/DECISIONS.md) · [PLAN](docs/PLAN.md) |
| `docs/images/` | Logo, C4 diagrams (sources in `src/`) and screenshots used in this README |

The effects lab and the design research are archived on the `archive/effects-lab` branch.

## Security and privacy

- **Passwords:** bcrypt (cost 12), 12–72 bytes; login errors never say which part was wrong.
- **Sessions:** server-side, and the database stores only a hash of the cookie token. HttpOnly +
  SameSite cookies, a CSRF token on every change, and rate limits on sign-in.
- **SQL:** parameterized only. The API's MySQL user can't change the schema.
- **Headers:** Helmet with a strict Content Security Policy.
- **Location:** your location is used for one request and never stored or logged.
- **Your data:** deleting your account removes your follows, alerts and reviews.

Details: [docs/SECURITY.md](docs/SECURITY.md).

## Data and credits

- **Inspections and licenses:** City of Boston, Analyze Boston, released under the Open Data Commons
  Public Domain Dedication and License (PDDL). The City data has no photos. Pictures in the app are
  licensed stock images of dishes, never of the actual restaurant ([docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md)).
- **Map:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Fonts and icons:** Geologica and SUSE Mono (SIL Open Font License), Tabler Icons (MIT). The logo's wordmark is
  set in Geologica.
- **Packages:** every dependency's license is in
  [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md).
