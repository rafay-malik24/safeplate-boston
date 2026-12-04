# SafePlate Boston: Security Controls

Baseline: OWASP Top 10 (2021/2025) and OWASP ASVS 4.0 Level 1. Each control lists the threat it
addresses, where it lives, and how it is verified. Status: **P** = planned (phase), **✓** = done.

## Database access
| # | Control | Protects against | Where | Verified by | Status |
|---|---|---|---|---|---|
| D1 | Parameterized queries only (`?` + `pool.execute`; `executemany` in ETL) | SQL injection (A03) | backend/src/db, etl/ | SQLi tests on search/filters | ✓ P4 |
| D2 | Identifier whitelists (procedure names, ORDER BY) | Injection via identifiers | backend/src/db/queries.ts, sp_search CASE | Code review + tests | ✓ P4 |
| D3 | `multipleStatements: false` | Stacked-query injection | pool config | Config test | ✓ P4 |
| D4 | Least privilege: API = `safeplate_app` (SELECT/INSERT/UPDATE/DELETE/EXECUTE on safeplate.*); ETL/DDL = `safeplate_migrator` | Blast radius of a compromise (A01/A05) | db/setup/00_users.sql | `SHOW GRANTS` check | ✓ P3 |
| D5 | Pagination and limits inside procedures; capped page sizes | Resource exhaustion | db/schema/05_procedures.sql | Tests | ✓ P3/P4 |

## Secrets
| # | Control | Protects against | Where | Verified by | Status |
|---|---|---|---|---|---|
| S1 | No hardcoded credentials (code, tests, seeds); everything from .env | Credential leaks (A07) | all | grep in review; .gitignore | ✓ P1 policy |
| S2 | Env validated with zod at startup, fail fast | Misconfiguration (A05) | backend/src/env.ts | Startup test | ✓ P4 |
| S3 | .env, option files, certs gitignored; `.env.example` placeholders only | Secret commits | .gitignore | git check | ✓ P1 |
| S4 | Admin created by seed script from SEED_ADMIN_* env | Default credentials | scripts/seed-admin | Manual | ✓ P4 |
| S5 | DB CLI uses a generated, gitignored option file (no password on argv) | Password exposure in process list/history | scripts/db-reset | Manual | ✓ P3 |

## Passwords
| # | Control | Protects against | Where | Verified by | Status |
|---|---|---|---|---|---|
| P1 | bcrypt, saltRounds 12; hashes start `$2b$12$` | Offline cracking (A02) | auth plugin | Test asserts prefix | ✓ P4 |
| P2 | Reject passwords > 72 UTF-8 bytes; min 12 chars | Silent truncation; weak passwords | shared/src/schemas.ts | Tests | ✓ schema P1 / P4 test |
| ✓ P3 | One generic login error + bcrypt.compare against a dummy hash for unknown emails | Account enumeration (timing) | auth plugin | Test | ✓ P4 |

## Encryption
| # | Control | Protects against | Where | Status |
|---|---|---|---|---|
| E1 | Passwords hashed, never encrypted; no gratuitous field encryption | Reversible password storage | — | ✓ policy |
| E2 | If ever needed: AES-256-GCM, 32-byte env key, fresh 12-byte IV, store IV+tag+ciphertext, verify tag; never CBC-without-MAC/ECB/reused IV | Weak crypto (A02) | backend/src/crypto.ts (only if needed) | not needed yet |

## Sessions and authentication
| # | Control | Protects against | Where | Verified by | Status |
|---|---|---|---|---|---|
| A1 | Random 32-byte token cookie: HttpOnly, SameSite=Lax, Secure in prod, no Domain | Token theft via XSS; cross-site sends | auth plugin | Test cookie flags | ✓ P4 |
| A2 | USER_SESSION stores only SHA-256(token) | DB leak → session hijack | 01_tables.sql | Review | ✓ P3/P4 |
| A3 | New session on login; logout deletes it | Session fixation | auth plugin | Test | ✓ P4 |
| A4 | 7-day idle, 30-day absolute expiry | Long-lived stolen sessions | auth plugin | Test | ✓ P4 |
| A5 | CSRF token on every state-changing route + Origin must equal APP_ORIGIN | CSRF (A01) | csrf hook | Tests (missing token, foreign Origin) | ✓ P4 |
| A6 | Server-side authorization on every route; role checks (owner/admin) | Broken access control (A01) | route preHandlers | 401/403 tests | ✓ P4 |
| A7 | Object-level checks: `WHERE alert_id = ? AND user_id = ?` | IDOR | queries.ts | User A vs B tests | ✓ P4 |

## Abuse and input
| # | Control | Protects against | Where | Verified by | Status |
|---|---|---|---|---|---|
| I1 | @fastify/rate-limit: ~5/min/IP on register + login, per-account backoff; moderate global limit | Brute force, credential stuffing | app.ts | Rate-limit tests | ✓ P4 |
| I2 | zod on every input: types, lengths (review ≤ 2,000), lat/lng ranges, radius + page caps, enums | Injection, abuse, crashes | shared/src/schemas.ts | Tests | ✓ schemas P1 / P4 |
| I3 | Request body size limit | Memory exhaustion | Fastify bodyLimit | Test | ✓ P4 |
| I4 | Plain-text rendering only; no dangerouslySetInnerHTML | Stored XSS (A03) | frontend | Lint/grep | ✓ P1 |

## Headers and transport
| # | Control | Protects against | Status |
|---|---|---|---|
| H1 | @fastify/helmet CSP: default-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; media-src 'self'; style-src 'self' https://api.fontshare.com; font-src 'self' https://cdn.fontshare.com; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'. Fontshare hosts only appear because ITF FFL fonts can't be self-hosted from the repo (ADR-013); dropping type pairing 4 removes both. Each Fontshare request discloses the visitor's IP to Fontshare (noted in the privacy page in Phase 5). | XSS, clickjacking, data exfiltration | ✓ P4 |
| H2 | HSTS (prod), X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin (keeps a Referer for OSM) | Downgrade, MIME sniffing, referrer leaks | ✓ P4 |
| H3 | CORS off (same-origin); if ever needed: strict allowlist, never `*` with credentials | Cross-origin data theft | ✓ design |
| H4 | HTTPS in production | Eavesdropping | P6 |

## Privacy and logging
| # | Control | Protects against | Status |
|---|---|---|---|
| L1 | Location used only for its request; never stored or logged (nearby query params redacted from logs) | Location tracking | ✓ P4/P5 |
| L2 | pino redacts password, cookie, set-cookie, authorization, token, csrf fields | Secrets in logs (A09) | ✓ P4 |
| L3 | DELETE /me cascades to sessions, follows, alerts, reviews | Data retention | ✓ P3/P4 |
| L4 | Service worker never caches /api user data or map tiles | Data left on shared devices | P6 |

## Dependencies
| # | Control | Status |
|---|---|---|
| X1 | Lockfiles committed; `npm audit --omit=dev` and `pip-audit` show no high/critical before each phase commit | every phase |
| X2 | Only needed packages; licenses MIT/ISC/BSD/Apache-2.0 (fonts OFL); THIRD_PARTY_LICENSES.md regenerated | every phase |

## Security tests (Vitest, Phase 4)
1. SQL injection strings in search and filters return normal results, never errors or extra rows.
2. User A cannot read, mark, or delete user B's alerts, follows, or reviews.
3. Protected routes: 401 without a session, 403 for the wrong role.
4. State-changing requests without a valid CSRF token, or with a foreign Origin, are rejected.
5. Login and register rate limits trigger.
6. Passwords < 12 chars or > 72 bytes rejected; stored hashes start with `$2b$12$`.
