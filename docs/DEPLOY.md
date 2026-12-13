# Deploying SafePlate on Cloudflare

SafePlate runs as **one Cloudflare Worker** named `safeplate`:

- It serves the React build as static files. Static files are free and run no code.
- It runs the `/api/v1` routes in `worker/src`.
- It uses **one D1 database**, also named `safeplate`.
- The address is `https://safeplate.<your-subdomain>.workers.dev` until a custom domain is added.

Sign-in is Google only. The Nearby map uses Google Maps when a browser key is set, and OpenStreetMap otherwise.

## What it costs, and what stops a surprise bill

**Cloudflare Workers Paid** costs $5 a month. Per month it includes:
- 10 M requests
- 30 M CPU-ms
- D1: 25 B rows read, 50 M rows written, and 5 GB of storage

Above that:

| Usage | Price |
|---|---|
| Requests | $0.30 per million |
| CPU time | $0.02 per million CPU-ms |
| D1 rows read | $0.001 per million |
| D1 rows written | $1 per million |

Static file requests are free. Cloudflare has **no hard spending cap** on Paid; its budget alerts only send e-mail. So SafePlate brings its own guards:

| Guard | Where | What it does |
|---|---|---|
| Rate limits | `wrangler.jsonc` `ratelimits`, `src/app.ts` | Each limit is counted per Cloudflare location. **API:** 300 requests a minute per IP. **Sign-in:** 10 starts and callbacks a minute per IP. **Writes:** 30 a minute per user. Over a limit, the answer is 429. |
| CPU cap | `limits.cpu_ms: 200` | A runaway request stops at 200 ms of CPU. The default ceiling is 30 s. |
| Cheap reads | `src/data/catalog.ts`, `SNAPSHOT` | Search, suggest and nearby run on an in-memory catalog that refreshes every 10 minutes. Insights read precomputed JSON. Typical requests read a handful of rows. |
| Log sampling | `observability.head_sampling_rate: 0.1` | A flood can't run up log volume. |
| **Spend guard** | `src/guard.ts`, cron every 10 min | It reads this billing cycle's account usage from the GraphQL Analytics API and prices what's over the included amounts. At `BUDGET_USD` (default **$10** of overage) it does two things: the API starts answering 503, and the Worker's workers.dev route is switched off. The site stays offline until you turn it back on (see below). A failed usage read is logged and never takes the site down. |
| Cloudflare budget alert | Dashboard → Billing | Sends e-mail only. Keep it on as a second signal. |

**Google Maps** bills per map load. The key is visible in the page, as browser keys always are, so it's protected by restrictions and a quota:
- **Referrer restriction:** only your site's address can use the key.
- **API restriction:** the key works only for the Maps JavaScript API.
- **Daily quota:** a cap on map loads per day.

Nearby loads Google Maps only when the map appears. One map is kept for the whole visit, so going back to Nearby isn't another load. If Google refuses the key, the page falls back to OpenStreetMap.

## One-time setup (Rafay, in the browser)

1. **Cloudflare plan and address.**
   - Dashboard → Workers & Pages → Plans → **Workers Paid**. Add the payment method.
   - Workers & Pages → pick a **workers.dev subdomain**. The app address will be `https://safeplate.<subdomain>.workers.dev`. Call this address `APP` below.
   - Billing → note the day your billing cycle starts. It goes in `BILLING_DAY`.
2. **Google sign-in (OAuth client).** Google Cloud Console → a new project, then:
   - **APIs & Services → OAuth consent screen.**
     - User type **External**, app name SafePlate, and your support e-mail.
     - Scopes: `openid`, `email`, `profile`. These are non-sensitive, so Google needs no verification review.
     - Publish the app ("In production") so anyone can sign in, not only test users.
   - **Credentials → Create credentials → OAuth client ID → Web application.**
     - **Authorized JavaScript origins:** `APP` and `http://localhost:5173`.
     - **Authorized redirect URIs:** `APP/api/v1/auth/google/callback` and `http://localhost:5173/api/v1/auth/google/callback`.
     - Keep the **client ID** and the **client secret**.
3. **Google Maps key.** Same project, then:
   - **APIs & Services → Library →** enable **Maps JavaScript API**.
   - **Credentials → Create credentials → API key**, then edit the key:
     - **Application restrictions:** Websites, with `APP/*` and `http://localhost:5173/*`.
     - **API restrictions:** Restrict key → only **Maps JavaScript API**.
   - **Quotas:** Google Maps Platform → Quotas → Maps JavaScript API. Tick the per-day map-loads quota → Edit → about **300**. That's roughly 9,300 a month, inside the 10,000 free Dynamic Maps loads; past those, Google charges $7 per 1,000. Daily quotas reset at midnight Pacific. This quota is the only hard stop on Google's side.
   - Optional: Google Maps Platform → **Map management → Create Map ID** (JavaScript, vector). Without one, `DEMO_MAP_ID` is used.
   - **Billing → Budgets & alerts:** a budget of a few dollars with e-mail alerts. Google budgets only alert; they don't stop Maps spending.
4. **Cloudflare API token for the spend guard.**
   - My Profile → API Tokens → Create custom token.
   - Permissions: **Account → Account Analytics → Read** and **Account → Workers Scripts → Edit**. Scope it to your account only.
   - Keep the token. It's only ever stored as a Worker secret.

## Deploy

Run from the repo root. `wrangler login` opens a browser, so Rafay runs that one.

```sh
npx wrangler login                                    # once, in your browser

# Database: create it and put the printed database_id into worker/wrangler.jsonc (d1_databases[0].database_id)
cd worker
npx wrangler d1 create safeplate
npx wrangler d1 execute safeplate --remote --file=../d1/schema.sql
npx wrangler d1 execute safeplate --remote --file=../d1/lookups.sql
npm run d1:build                                      # ETL → data/build/d1-data.sql (~157 MB)
npx wrangler d1 execute safeplate --remote --file=../data/build/d1-data.sql

# Settings: APP_ORIGIN and BILLING_DAY in wrangler.jsonc "vars", then the secrets (each one prompts for its value)
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET                # 48+ random characters, e.g. the output of:
                                                      # node -e "console.log(require('crypto').randomBytes(36).toString('base64url'))"
npx wrangler secret put ADMIN_EMAILS                  # your Google e-mail (comma-separated for more)
npx wrangler secret put CF_API_TOKEN                  # the spend-guard token from step 4
npx wrangler secret put CF_ACCOUNT_ID
cd ..

# Map key for the build (gitignored file; the key ends up in the page, which is why it's restricted)
#   frontend/.env.production.local:
#     VITE_GOOGLE_MAPS_API_KEY=...
#     VITE_GOOGLE_MAPS_MAP_ID=...      (optional)
npm run deploy                                        # builds the frontend, then wrangler deploy
```

Importing the full data writes about 1.1 M rows plus their index entries. That's a few million rows written, well inside the 50 M a month included, but **over the Free plan's 100,000 a day**. Upgrade to Paid first.

After the first deploy:
- Open `APP` and sign in with Google.
- Check that Nearby shows the Google map.
- On Nearby, click a pin. The info card should open, and hovering a pin should lift it. Check the dark theme too: switching the theme rebuilds the map in Google's dark scheme.
- Open the browser console. There should be no CSP errors. If Google Maps works without `'unsafe-eval'`, drop it from `frontend/public/_headers`.
- In the Cloudflare dashboard, open the Worker's **Logs** and find a `spend guard` line within 10 minutes. It shows the usage it read.

## If the spend guard trips

You'll see the site offline (workers.dev off) and, in the Worker logs, `SPEND GUARD TRIPPED` with the estimate.

1. Find out what happened: the dashboard's Workers and D1 metrics, and the Worker logs.
2. Fix the cause. Examples: block an abusive network with a WAF rule (needs a custom domain), lower a rate limit, or raise `BUDGET_USD` if the traffic is real.
3. Clear the flag:
   `npx wrangler d1 execute safeplate --remote --command "DELETE FROM SETTING WHERE key = 'killed'"`
4. Turn the address back on. Either redeploy (`npm run deploy`, since `workers_dev: true` re-enables it), or go to Workers & Pages → safeplate → Settings → Domains & Routes → workers.dev → Enable.

## Local development

- `npm run d1:local` loads the local D1 copy (`.wrangler/`, gitignored) from `d1/` and `data/build/`.
- `npm run dev` runs `wrangler dev` on :8787 plus Vite on :5173. Use the app at http://localhost:5173.
- `worker/.dev.vars` (gitignored, copy `worker/.dev.vars.example`) holds the local settings. With `DEV_LOGIN=1`, `/api/v1/auth/dev?email=you@example.com` signs in without Google. This only works on an `http://localhost` origin.
- `npm run dev:mock` runs the app on sample data with no server.
- `npm run test:api` runs the Worker tests (a local D1 through wrangler).

## Not done yet

- **Monthly City data refresh.** `d1-data.sql` loads an empty database. A refresh must keep users' follows and reviews: upsert places, insert only new inspections so followers get alerts, then derive and snapshot again. That path still has to be built.
- **Custom domain.** With one, the Cache API and WAF rules become available. workers.dev doesn't offer either.
