# ScamShield — Project Audit & Phased Implementation Plan

Status: **PHASE 5 COMPLETE** (audit, architecture, UI, backend and core analysis engine verified)

Owner decisions confirmed: file-backed dev fallback for MongoDB, AI seam only (rule-based core), telemetry dashboard as the primary demo surface.

---

## 1. PHASE 1 AUDIT — CURRENT STATE

### 1.1 Project structure

```
scamdetect/
├── .git/                     # single commit: "Initial commit from Create Next App"; working tree clean
├── .next/                    # dev/build output (generated)
├── app/
│   ├── favicon.ico
│   ├── globals.css           # default Tailwind v4 starter CSS
│   ├── layout.js             # Geist/Geist_Mono fonts, default metadata, html lang="en"
│   └── page.js               # untouched create-next-app starter page
├── public/                   # starter SVGs only (next.svg, vercel.svg, globe.svg, window.svg, file.svg)
├── node_modules/
├── AGENTS.md                 # Next.js-generated agent rules (auto-restored by `next dev`)
├── eslint.config.mjs         # flat ESLint config (Next 16)
├── jsconfig.json             # "@/*" -> "./*"
├── next.config.mjs           # cacheComponents: true, partialPrefetching: true, turbopack CSS rule
├── package.json / package-lock.json
└── README.md                 # default create-next-app README
```

There is **no existing application functionality** to preserve beyond the starter template. There is no `src/` directory: routes live in root-level `app/`. No `app/api/`, no database layer, no auth, no tests, no docs beyond the starter README, and no `.env.local`.

### 1.2 Installed technologies (confirmed from `package.json` / `node_modules`)

| Item | Version | Notes |
|---|---|---|
| Next.js | 16.5.0 | App Router; Turbopack default; `cacheComponents: true`; `partialPrefetching: true` |
| React / React DOM | 19.3.1 | React 19.2+ APIs available |
| Tailwind CSS | 4.3.3 | v4 via `@tailwindcss/turbopack`; CSS-first theme in `globals.css` |
| Node.js | 24.12.0 | meets Next 16 minimum (20.9+) |
| npm | 11.6.2 | npm registry reachable |
| zod | 4.6.7 | present **transitively**; must be declared as a direct dependency |
| sharp | 0.35.6 | present transitively; usable for image processing |
| Python | 3.13 | available, but no `tesseract` binary installed |

Not installed / not declared: `mongodb`, `bcrypt`/`bcryptjs`, `jose`, `framer-motion`, `lucide-react`, OCR library, test runner (Vitest/Jest), PDF export library.

### 1.3 Next.js 16 constraints read from bundled docs (`node_modules/next/dist/docs/`)

- Route Handlers are `app/api/**/route.js` exporting `GET`/`POST`/... using Web `Request`/`Response`. A `route.js` cannot share a segment with `page.js`.
- With `cacheComponents: true`, `dynamic = 'force-static'` is unsupported; GET handlers run at request time unless they use `use cache` in a helper.
- `cookies()`, `headers()`, `params`, `searchParams` are **async-only** in Next 16: `await cookies()`, `await params`.
- Any component/layout reading the session must sit behind a `<Suspense>` boundary; use `use cache: private` for session-derived data. Keep raw user/session data out of cache keys and out of Client Components.
- Runtime secret configuration must use env vars read server-side (`NEXT_PUBLIC_` only for public values).
- `middleware` is deprecated in favour of `proxy.js` exporting `proxy()` (Node.js runtime; no Edge). Not needed for v1 if rate limiting is done in route handlers/DB.
- `next lint` removed: use the `eslint` CLI (`npm run lint` already configured).
- Fonts: `next/font/google` needs network at build; for reliability and Bangla support we will self-host or use a CSS `@font-face`/system fallback strategy for Noto Sans Bengali rather than depending on a Google Fonts fetch during a live demo.

### 1.4 Environment / infrastructure findings

- **No MongoDB server running**, no `mongod` binary, no Docker, no `MONGODB_URI` / `.env.local`. This is the single biggest blocker to "real database records".
- No paid API keys configured (acceptable: core must work without paid APIs).
- npm registry is reachable, so missing packages can be installed in Phase 3/4.
- OCR: no system Tesseract binary; Python alone is insufficient. A pure-JS OCR path (`tesseract.js`, dynamically imported) is the practical option; `sharp` is already available for image normalisation.

### 1.5 Gap analysis vs. requirements

| Requirement area | Status |
|---|---|
| Landing page | Missing — starter placeholder only |
| Design system / telemetry UI | Missing |
| Auth + RBAC (guest/user/moderator/admin) | Missing |
| MongoDB + indexes | Missing (and no server available) |
| Text / URL / image analysis engine | Missing |
| Bangla + English explanations | Missing |
| Community reports, moderation, threat intel | Missing |
| Dashboards, history, learning center, admin panel | Missing |
| Demo Mode scenarios | Missing |
| Security (rate limit, SSRF, file validation, audit) | Missing |
| Tests / documentation | Missing |

---

## 2. PROPOSED ARCHITECTURE

### 2.1 Directory layout (compatible adjustment: keep root `app/`, not `src/app/`)

```
app/
  layout.js, page.js (landing), globals.css, not-found.js, error.js, loading.js
  (auth)/login/page.js, (auth)/register/page.js
  dashboard/page.js, dashboard/history/page.js, dashboard/reports/page.js, ...
  check/page.js, analyze/url/page.js, analyze/image/page.js
  reports/..., threats/..., learn/..., demo/page.js
  moderator/..., admin/...
  api/auth/..., api/analyze/..., api/reports/..., api/threats/..., api/learning/..., api/admin/...
components/
  ui/ (buttons, cards, skeletons, toasts, dialogs)
  telemetry/ (histogram, threat strip, globe/radar, gauges, tick columns)
  forms/, layout/ (top bar, segmented pill nav, theme/language controls)
lib/
  db.js (Mongo connection + adapter), models.js (collections/indexes)
  auth.js (session, password hashing, RBAC), rate-limit.js, errors.js, validate.js
  analysis/ (text-rules.js, url.js, scoring.js, explain.js, ai-provider.js, index.js)
  reports.js, threats.js, audit.js, demo-scenarios.js
data/ (seed-only safety articles + demo scenarios; no fake production stats)
tests/ (Vitest unit + API integration tests)
docs/ (generated PDFs if implemented)
```

`@/*` already maps to the project root in `jsconfig.json`, so `@/lib/...`, `@/components/...` work without config changes.

### 2.2 Data layer

Use the official `mongodb` driver with a cached client (singleton across HMR). Collections and key indexes:

- `users`: unique `email`, `role`, `passwordHash`, `status`, `createdAt`, `lastLoginAt`
- `sessions`: `tokenHash` unique, `userId`, `expiresAt` (TTL index) — enables revocation on logout/suspend
- `analyses`: `{ userId, inputType, inputHash, riskScore, riskLevel, category, analysisResult, createdAt }`; indexes `(userId, createdAt desc)`, `(riskLevel, createdAt desc)`, `(category, createdAt desc)`, text index on searchable summary
- `scam_reports`: indexes `(status, createdAt desc)`, `(reporterId, createdAt desc)`, normalized `fingerprint` for duplicate detection
- `threat_intelligence`: normalized `domain` unique/sparse, `(category, createdAt desc)`, text index
- `saved_threats`, `safety_articles`, `moderation_logs`, `audit_logs`, `system_settings`

**Local dev decision:** because no MongoDB is provisioned, the DB layer will expose a small async repository interface. Primary implementation uses the MongoDB driver when `MONGODB_URI` is set. If it is absent, a clearly-labelled JSON-file development adapter (`DATA_BACKEND=file`, default only in development) keeps the app fully runnable for local review; it is explicitly marked as non-production and never mixed with Mongo data. Dashboard metrics are aggregate queries over real stored documents in both modes — no hard-coded counts.

### 2.3 API contracts

Standard envelope: `{ success: true, data: {...} }` / `{ success: false, error: { code, message } }`. Zod schemas are the single source of validation. All list endpoints support `page`, `limit`, `q`, filters and return `{ items, page, limit, total }`. Errors: 400 validation, 401 unauthenticated, 403 forbidden, 404 missing, 409 duplicate, 429 rate limited, 500 opaque server error.

Endpoints per the brief: `/api/auth/*`, `/api/analyze/{text,url,image,history,[id]}`, `/api/reports/*`, `/api/threats/*`, `/api/learning/*`, `/api/admin/*`. Additional small endpoints only where a page needs data (e.g. `/api/me/saved`).

### 2.4 Auth & authorization

- `bcryptjs` for password hashing (pure JS, portable on Windows; bcrypt-compatible), `jose` for signed session JWTs stored in an **HttpOnly, Secure (prod), SameSite=Lax** cookie; server-side session records in Mongo for revocation.
- `requireAuth(roles)` helper used in **every** mutating/protected route handler; ownership checks (`userId` matches session) before any read/update/delete of analyses and reports.
- Role ladder: guest < user < moderator < admin; moderator inherits user; admin inherits all.
- CSRF: `SameSite=Lax` + origin check for state-changing requests; no tokens persisted in localStorage.
- Rate limiting: in-process sliding-window map per IP+route for v1 (documented as single-instance; Mongo-backed counter if multi-instance is needed later).

### 2.5 Analysis engine (deterministic first, AI optional)

Pure server-side modules, no fabricated results:

1. Normalize + validate (length caps, Unicode/Bangla-aware, strip control chars).
2. Extract indicators: advance-fee phrases (EN/BN), urgency/pressure, OTP/password requests, payment/wallet handles, job-offer signals, investment/guaranteed-return claims, impersonation, giveaways, URL features (IP literal, homoglyph/lookalike, punycode, excessive subdomains, suspicious params, scheme, brand+wrong-TLD heuristics).
3. Transparent weighted scoring: `score = clamp(sum(rule weights) + intel adjustment, 0, 100)`, with every point traceable to a `detectedSignal`; confidence derived from signal count/strength. Tiers 0–29 / 30–59 / 60–79 / 80–100.
4. Classification picks the category with the highest matched weight (fallback `other_suspicious_activity`).
5. Explanations produced from templates in Bangla and English, with a "heuristic assessment — not a verified fact" disclaimer; separate provenance labels for verified intel, rule indicators, AI output, and community allegations.
6. Optional LLM provider behind `AI_PROVIDER` env flag; if unavailable or unconfigured, engine returns the same rule-based result with `aiStatus: 'unavailable'`.
7. URL safety: parse + DNS resolve, block private/loopback/link-local/metadata IP ranges, re-check redirects, cap redirects/timeout/response bytes, never render or execute fetched content; reputation only via configured API and treated as untrusted.
8. Image: `sharp` normalisation + `tesseract.js` OCR (dynamic import), EN/BN text into the same text engine; on failure return a clear `ocr_unavailable` state and a manual-paste path.

### 2.6 UI / visual system

Tailwind v4 tokens in `globals.css` (deep navy `#040911`–`#091523`, panel `rgba(10,22,36,.78)`, borders `rgba(148,163,184,.14)`, cyan/amber/red severity scale, `tabular-nums`). Dark default, light theme via `data-theme` on `<html>`. Telemetry components (histogram, signature strip, globe/radar with BD highlight, radial gauges, tick columns) are interactive and filter real analysis data; no fabricated counts. Framer Motion only for meaningful state transitions (active pill, filter changes, gauge values); respect `prefers-reduced-motion`. Accessibility: keyboard nav, focus rings, ARIA labels, contrast-checked colors, skeletons, empty/error states, toasts, confirm dialogs.

---

## 3. PHASED EXECUTION PLAN (with verification gates)

| Phase | Deliverables | Verification gate |
|---|---|---|
| **1 — Audit** (done) | This document | Workspace inspected; docs read; gaps and risks listed; no app code changed |
| **2 — Architecture** | `docs/architecture.md`, `docs/database_schema.md` (collections + indexes), `docs/api_status.md` (contract skeleton), env template `.env.example`, dependency install (`mongodb`, `zod`, `bcryptjs`, `jose`, `framer-motion`, `lucide-react`, `tesseract.js`, `vitest`, `@vitest/coverage-v8`) | `npm ls` clean; docs reviewed; confirm DB/OCR/AI decisions with owner |
| **3 — UI Foundation** | Design tokens, root layout (themes, fonts, metadata), top bar + segmented pill nav, landing page sections 1–10, skeletons/toasts/dialog primitives, responsive checks | `npm run build` passes; landing page renders at desktop/mobile; a11y basics (labels, focus, contrast) |
| **4 — Backend Foundation** | Mongo adapter + file dev adapter, indexes, auth (register/login/logout/me), RBAC helper, rate limiter, error/validation utilities, audit-log helper | API smoke tests for auth + 401/403/404/429; password hashes never logged; verify indexes created |
| **5 — Core Engine** | Text rules + scoring + category + bilingual explanations, URL analyzer with SSRF guards, optional AI provider, history persistence | Unit tests: known scam samples score high, benign text low, empty/oversized input rejected, private-IP URLs blocked; demo scenarios return real engine output |
| **6 — Advanced Features** | Screenshot OCR (graceful fallback), reports + duplicate detection + status tracking, threat intel, user dashboard (real aggregates), history filters/pagination, learning center | Integration tests for report ownership + duplicate handling; OCR failure path verified; dashboard numbers match DB counts |
| **7 — Admin & Moderator** | Analytics, user management, moderation workflow (verify/reject/merge/notes), threat records, AI config, audit log viewer | RBAC matrix test: user cannot access moderator/admin routes; moderator cannot manage users; actions logged |
| **8 — Security & Performance** | Headers/CSP, input/output encoding review, upload hardening, SSRF re-test, query/index review, debounced search, lazy imports, cache policy | Security checklist run; no private data cached cross-user; Lighthouse/manual perf pass |
| **9 — Final Testing** | Full Vitest suite, edge cases from brief, mobile responsiveness sweep, runtime error sweep | All tests executed and passing; report actual command output; fix real failures only |
| **10 — Competition Prep** | 5 demo scenarios, 2–3 minute script, `demo_guide.md`, `presentation_guide.md`, `progress.md`, `todo.md`, final README, honest limitations | Demo run end-to-end from clean state; docs reflect verified status only |

Each phase ends with an update to `progress.md` / `todo.md` (created in Phase 2) before the next phase starts. No phase is marked complete on an unrun build or test.

---

## 4. RISKS & MITIGATIONS

1. **No MongoDB available** — highest risk. Mitigation: repository adapter with Mongo primary + labelled file backend for local dev; ask owner for Atlas URI if a real shared DB is required for judging.
2. **OCR quality (especially Bangla)** — no system Tesseract. Mitigation: `tesseract.js` with dynamic import and language download failure handling; always provide manual text paste; document limitations honestly.
3. **Next 16 Cache Components + auth** — session reads break static prerendering. Mitigation: follow bundled docs: `<Suspense>` boundaries, `use cache: private`, no session reads in layouts without boundaries, no secrets in cache keys.
4. **False confidence / fabricated stats** — mitigation: heuristic labels, provenance separation, all dashboard numbers queried from storage, sample data only in clearly labelled demo/learning content.
5. **SSRF / malicious uploads** — mitigation: strict URL allow/deny with DNS re-resolution and redirect checks, byte caps, magic-byte + size validation, no public serving of uploads.
6. **Scope vs. time** — mitigation: build vertically in the order above; keep each phase shippable; document incomplete features rather than stubbing UI controls.
7. **Dependency install on Windows** — mitigation: prefer pure-JS packages (`bcryptjs`, `tesseract.js`); avoid native builds where possible.

---

## 5. DECISIONS (resolved)

1. **Database**: MongoDB driver primary; local file-backed development adapter when `MONGODB_URI` is unset (approved).
2. **AI provider**: rule-based core with a documented optional-provider seam, disabled by default (approved).
3. **Visual scope**: telemetry command interface is the primary demo surface; landing page also polished (approved).

## 6. PHASE 2 VERIFICATION (executed)

- Created `docs/architecture.md`, `docs/database_schema.md`, `docs/api_status.md`, `.env.example`; `.gitignore` updated to keep `.env.example` commit-able.
- Installed declared dependencies: `mongodb@7.10.0`, `zod@4.6.7`, `bcryptjs@3.0.3`, `jose@6.2.19`, `framer-motion@15.0.1`, `lucide-react@1.88.0`, `tesseract.js@7.0.0`, plus dev `vitest@5.1.2` and `@vitest/coverage-v8@5.1.2`.
- `npm run lint` — passed.
- `npm run build` — passed (Next 16.5.0, Turbopack, 4 static pages).
- Carried forward: pre-existing ESLint 10 peer warnings from starter (lint still passes); no system Tesseract; starter still uses Google Fonts pending Phase 3 replacement.

## 7. PHASE 3 VERIFICATION (executed)

- Replaced starter layout/CSS with telemetry design tokens (dark default, light theme, reduced motion), self-hosted Noto Sans Bengali (`app/fonts/`), and a `useSyncExternalStore`-based theme/language provider.
- Built top bar with animated segmented pill navigation, UI primitives (button/card/badge/skeleton/toast/confirm dialog), landing page with all 10 sections, `/check` page, a checker UI wired to `/api/analyze/text`, the interactive telemetry board, and loading/error/404 states.
- `npm run lint` — passed after fixing React 19 effect-state lint findings and a Next navigation warning.
- `npm run build` — passed (5 static pages).
- Dev smoke test: `/` → 200, `/check` → 200, unknown route → 404. Landing HTML includes hero, histogram, counters, radar, FAQ, and three bundled font files.
- Carried forward: analysis API is implemented in Phase 5; `/login`, `/threats`, `/learn` routes arrive in Phases 4–6; telemetry shows zero-real-data empty states, never invented numbers.

## 8. PHASE 4 VERIFICATION (executed)

- Built `lib/db.js` (MongoDB driver + development JSON adapter, indexes, repository API), `lib/auth.js` (bcrypt cost 12, Jose HS256 sessions, RBAC, cookie handling, origin checks), `lib/validate.js`, `lib/schemas.js`, `lib/rate-limit.js`, `lib/audit.js`, `lib/errors.js`, `lib/dal.js`.
- Implemented `/api/auth/{register,login,logout,me}`, login/register pages, auth-aware top bar, and a dashboard shell whose counters come from real DB queries.
- `npm test` — **21/21 passed** across 5 files (hashing, tokens, roles, repository filters/ownership, rate limits, validation, full auth API flows).
- `npm run lint` — passed. `npm run build` — passed (10 routes, including 4 dynamic API routes).
- Next 16 finding: route segment `runtime = 'nodejs'` is rejected when `cacheComponents` is enabled; removed. Prerender bailout errors are rethrown by the API error wrapper so routes correctly become dynamic.
- Live API smoke test: register 201, login 200, `/me` 200 with cookie, `/me` 401 without cookie.

## 9. PHASE 5 VERIFICATION (executed)

- Built `lib/analysis/{rules,scoring,explain,text,url,ai-provider,store,schemas}.js`. Every score point is traceable to a named rule; tiers, confidence, categories and bilingual explanations are deterministic. The AI seam is disabled by default and never affects scoring.
- URL analyzer blocks private/loopback/link-local/metadata targets before network access, rejects credentials and non-HTTP schemes, applies structure heuristics, and treats reputation data as untrusted; redirect following is opt-in.
- Implemented `/api/analyze/{text,url,history,[id]}` with guest limits, ownership checks, pagination, audit and rate limits, plus the `/analyze/url` UI.
- `npm test` — **39/39 passed** across 7 files. `npm run lint` — passed. `npm run build` — passed (15 routes).
- Live smoke: fake-job sample → 76/high/`fake_job_offer` with 3 signals; `http://127.0.0.1/admin` → 100, `networkBlocked: true`.
