# ScamShield — System Architecture

Version: 1.0 (Phase 2 baseline). All statements describe the intended implementation; features are not marked complete until their phase verification gate passes.

## 1. System context

ScamShield is a Bangla-first cyber-safety web application. It accepts suspicious text, URLs, and screenshots, runs a **transparent heuristic engine** (plus optional AI when explicitly configured), and returns an explainable risk score, evidence, and safety recommendations. It also stores user analyses, community reports, threat-intelligence records, and learning content, with role-based access for guests, users, moderators, and administrators.

```
Browser (RSC + selective Client Components)
        │  HTTPS / JSON
        ▼
Next.js 16 App Router
  ├── app/**/page.js         Server Components by default
  ├── app/api/**/route.js    REST-style handlers (Web Request/Response)
  └── proxy.js (only if needed) — Node.js runtime; no Edge
        │
        ▼
Service layer (lib/)
  auth, rate-limit, validation, audit, analysis, reports, threats
        │
        ├──▶ Data adapters (lib/db.js)
        │      ├── MongoDB (official driver) — primary, when MONGODB_URI is set
        │      └── JSON file store — development only, clearly labelled
        │
        └──▶ Optional external providers (disabled by default)
               ├── AI provider (OpenAI-compatible, env-configured)
               ├── URL reputation API (env-configured)
               └── OCR worker (tesseract.js, in-process, dynamic import)
```

## 2. Presentation layer

- Server Components render public/static content (landing page, learning articles, threat lists) and query the data layer directly where no interaction is required.
- Client Components are used only for interaction: the scam checker, telemetry filters/gauges/globe, forms, toasts, theme/language switch, and dashboards with live filters.
- With `cacheComponents: true`, any component reading cookies/session is wrapped in `<Suspense>`; session reads use `use cache: private` helpers in `lib/auth.js`. No secrets or raw personal data enter cache keys or tags.
- Tailwind v4 design tokens live in `app/globals.css`. Dark telemetry theme is the default; light theme toggles `data-theme` on `<html>`. `Noto Sans Bengali` is self-hosted or system-fallbacked to avoid a build-time Google Fonts fetch.
- Motion: Framer Motion for meaningful transitions only (active pill, filtered bars, gauge counts); `prefers-reduced-motion` disables non-essential animation.

## 3. API layer

`app/api/**/route.js` handlers use Web `Request`/`Response`, validate input with Zod, and return a consistent envelope:

```json
{ "success": true, "data": { } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

Every protected handler calls `requireAuth(allowedRoles)` server-side; every resource handler checks ownership (`resource.userId === session.userId`) in addition to role. List endpoints use server-side pagination (`page`, `limit`) and safe filters built from allow-lists — never from raw client objects (NoSQL injection prevention).

Rate limiting is an in-process sliding window keyed by route + client IP for v1; the limitation (single instance) is documented. Security headers are configured in `next.config.mjs`.

## 4. Data layer

A repository interface in `lib/db.js` exposes typed async functions used by services. The MongoDB implementation uses a cached `MongoClient`, explicit collection helpers, and index bootstrap on first connection. The file adapter stores JSON under `.data/` (git-ignored) with atomic writes and the same interface; selected only in development when `MONGODB_URI` is absent. Collection schemas and indexes are specified in `database_schema.md`.

No dashboard statistic is hard-coded: every number is an aggregation over stored documents. Demo scenarios use fixed *inputs* but pass through the real engine; their outputs are never represented as real incidents or platform statistics.

## 5. Analysis pipeline (`lib/analysis/`)

```
input → normalize/validate → content-type detect → indicator extraction
      → deterministic rule scoring → optional AI assessment (seam)
      → evidence merge + category selection → risk tier + confidence
      → bilingual templated explanation → recommendations → persistence (if authenticated)
```

- `score = clamp(Σ matched rule weights + verified-intel adjustment, 0, 100)`. Every contribution appears in `detectedSignals`; no hidden score.
- Risk tiers: 0–29 low, 30–59 medium, 60–79 high, 80–100 critical. The UI labels the score a **heuristic risk score**, never a calibrated probability.
- `confidence` is derived from signal count and specificity, not asserted as model certainty.
- Provenance is explicit and separate: `verified_intel`, `rule_indicator`, `ai_assessment`, `community_allegation`. Explanations always include a limitation disclaimer.
- The optional AI seam (`lib/analysis/ai-provider.js`) is disabled unless `AI_PROVIDER` and credentials are configured. Provider output is treated as untrusted text, length-capped, and never used as the sole basis for a score. If it fails, the rule-based result is returned unchanged with `aiStatus: 'unavailable'`.

### URL safety (`lib/analysis/url.js`)

Parse/normalize → scheme allow-list (http/https) → reject credentials, embedded auth, and non-default ports where appropriate → DNS resolution → reject private, loopback, link-local, IPv4-mapped, multicast, and cloud-metadata ranges → bounded redirect chain (≤3) with re-validation at each hop → strict timeouts and response-size caps → structure/homoglyph/parameter heuristics → configured reputation lookup only. The fetched body is never rendered, stored, or executed; HTTPS is not treated as proof of safety.

### Image / OCR (`lib/analysis/image.js`)

Size (≤5 MB) and magic-byte validation → `sharp` normalisation/downscale → `tesseract.js` dynamic import with capped languages → extracted EN/BN text → same text engine → highlighted phrases + explanation. On OCR failure, return `ocr_unavailable` with a manual text-paste path; never fabricate extracted text. Uploads are stored outside `public/` under a non-executable directory with generated filenames and user ownership.

## 6. Auth & roles

- Passwords: `bcryptjs` hashes (cost ≥ 12); plaintext is never stored or logged.
- Sessions: `jose`-signed token in an HttpOnly, SameSite=Lax, Secure-in-production cookie; server-side session document allows revocation on logout, suspend, and password change.
- Roles: `guest` < `user` < `moderator` < `admin`; higher roles inherit lower permissions. Enforcement is in handlers/services, not the UI.
- Community reports never auto-label a person or organisation as fraudulent; verification requires moderator action with notes, and an appeals path exists.

## 7. Caching & performance

- Public learning/threat content may use `use cache` with `cacheLife` profiles.
- Private user data is never cached with `use cache`; session-derived reads use `use cache: private` (browser-only) or are keyed by an opaque user id with tags that are invalidated on mutation. No private data is shared across users.
- MongoDB queries use indexes from `database_schema.md`, projection to needed fields, and server-side pagination. Search inputs are debounced in the UI.
- Heavy modules (OCR, globe visualisation) are dynamically imported.

## 8. Audit & error handling

Mutations (auth, role changes, moderation, config changes, deletions) append immutable `audit_logs` entries with actor, action, target, and timestamp — never secrets or raw credentials. Production errors return opaque codes; stack traces are logged server-side only. Health/status of optional providers is exposed to admins via `/api/admin/...` without leaking keys.

## 9. Deployment & configuration

Configuration is entirely via environment variables documented in `.env.example` and README. Required for production: `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`. Optional: AI/reputation credentials, OCR language configuration. `DATA_BACKEND=file` is development-only and must never be used in production.
