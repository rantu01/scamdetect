# ScamShield — API Status & Contracts

Legend: **Done** = implemented and tests executed; **Planned** = designed, not yet implemented.

## Conventions

- Base: `/api` (App Router route handlers at `app/api/**/route.js`).
- Auth: `jose`-signed session in an HttpOnly cookie; `requireAuth(roles)` enforced server-side in every protected handler.
- Envelope: success `{ success: true, data }`; failure `{ success: false, error: { code, message } }`.
- Validation: Zod strict schemas (unknown keys rejected); pagination `?page=1&limit=20` (max 100).
- Error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `RATE_LIMITED` (429), `UPLOAD_ERROR` (400), `OCR_UNAVAILABLE` (503), `DB_UNAVAILABLE` (503), `INTERNAL_ERROR` (500).

## Endpoints

| Method | Path | Access | Status | Notes |
|---|---|---|---|---|
| POST | `/api/auth/register` | guest | Done | bcrypt hash, session cookie, audit; 10/10min limit |
| POST | `/api/auth/login` | guest | Done | Timing-equalized unknown-email path; 10/15min limit |
| POST | `/api/auth/logout` | user | Done | Revokes session record and clears cookie |
| GET | `/api/auth/me` | user | Done | Narrow DTO; no password hash or tokens |
| POST | `/api/analyze/text` | guest* | Done | Real weighted rule engine, bilingual output, optional AI seam, 20/min |
| POST | `/api/analyze/url` | guest* | Done | Structure + DNS + SSRF block, optional reputation, 20/min |
| GET | `/api/analyze/history` | user | Done | Ownership-scoped, paginated, allow-listed filters |
| GET | `/api/analyze/[id]` | user | Done | Owner or admin; async `params` |
| DELETE | `/api/analyze/[id]` | user | Done | Owner only, audit entry, origin check |
| POST | `/api/analyze/image` | user | Planned | Phase 6 — OCR fallback |
| POST | `/api/reports` | user | Planned | Phase 6 — duplicate fingerprint |
| GET | `/api/reports` | user | Planned | Own reports |
| GET | `/api/reports/[id]` | user | Planned | Owner, moderator, admin |
| PATCH | `/api/reports/[id]` | owner/moderator | Planned | Status transitions + ownership rules |
| GET | `/api/threats` | guest | Planned | Phase 6 — cacheable, paginated |
| GET | `/api/threats/[id]` | guest | Planned | Phase 6 |
| GET | `/api/learning` | guest | Planned | Phase 6 |
| GET | `/api/learning/[slug]` | guest | Planned | Phase 6 |
| GET | `/api/admin/analytics` | admin | Planned | Phase 7 — real aggregations |
| GET | `/api/admin/users` | admin | Planned | Phase 7 |
| PATCH | `/api/admin/users/[id]` | admin | Planned | Phase 7 |
| GET | `/api/admin/reports` | moderator+admin | Planned | Phase 7 |
| PATCH | `/api/admin/reports/[id]` | moderator+admin | Planned | Phase 7 |
| GET | `/api/admin/audit-logs` | admin | Planned | Phase 7 |
| GET | `/api/me/saved` | user | Planned | Phase 6 |
| POST/DELETE | `/api/me/saved` | user | Planned | Phase 6 |

`*` only when `FEATURE_GUEST_ANALYSIS !== 'false'`; rate limited and never persisted.

## Verification evidence

`npm test` — **39 tests passed across 7 files** (hashing, tokens, roles, repository, rate limits, validation, auth API flows, risk tiers, text/Bangla rules, URL SSRF/lookalike checks, AI seam, analysis API persistence/ownership/rate limits).

Live API smoke test: text sample → score 76 / high / `fake_job_offer` with 3 signals; internal URL → score 100, `networkBlocked: true`.

## Security matrix (enforced in handlers, not only in UI)

| Action | Guest | User | Moderator | Admin |
|---|---|---|---|---|
| Analyze text/URL | limited* | yes | yes | yes |
| Upload screenshot | no | yes | yes | yes |
| View own history / delete | no | own only | own only | all |
| Submit report | no | yes | yes | yes |
| Verify/reject reports | no | no | yes | yes |
| Manage users | no | no | no | yes |
| Manage threat intel/config | no | no | no | yes |
| View audit logs | no | no | no | yes |
