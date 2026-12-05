# ScamShield — Security Controls

Status: Phase 4 baseline. Items are marked implemented only after verification.

## Implemented (Phase 4)

| Control | Implementation | Evidence |
|---|---|---|
| Password storage | `bcryptjs` cost 12; plaintext never stored or returned | `lib/auth.js`, unit test asserts hash/verify and no plaintext in API response |
| Session tokens | `jose` HS256 JWT with `sub`, `role`, `jti`, expiry; minimal payload (no email/phone/password) | `lib/auth.js`, token tests |
| Session revocation | SHA-256 token hash stored in `sessions` collection; TTL index on `expiresAt`; logout sets `revokedAt` | `lib/auth.js`, API test verifies `/me` returns 401 after logout |
| Cookie hardening | HttpOnly, SameSite=Lax, `Secure` in production, Path=/, Max-Age | `sessionCookieOptions()` |
| CSRF | SameSite=Lax plus Origin/Host comparison on state-changing handlers | `assertSameOrigin()`, API test expects 403 for foreign Origin |
| RBAC | `hasRole()` hierarchy guest < user < moderator < admin; `requireAuth(roles)` in handlers; role re-read from DB, not trusted from token | `lib/auth.js`, role tests |
| Input validation | Zod strict objects reject unknown keys; text control-character stripping; ID format checks; capped pagination | `lib/schemas.js`, `lib/validate.js`, validation tests |
| NoSQL injection | Free-form query objects are never accepted; filters built from allow-listed fields; strict schemas | API patterns + validation tests |
| Rate limiting | Sliding window keyed by route + client IP (default 30/min; 10/10min for register, 10/15min for login) | `lib/rate-limit.js`, API rate-limit test |
| Error handling | Consistent envelope; production-safe messages; stack traces logged server-side only; prerender bailouts rethrown to Next | `lib/errors.js` |
| Audit logging | Register/login/logout/failures recorded with actor, action, hashed IP; no secrets or raw credentials | `lib/audit.js` |
| Data ownership | Repository helpers accept explicit filters; owner checks are applied per resource in later modules | `lib/db.js`, DB test deletes by owner id only |
| Secret management | All secrets from env vars; `.env.example` committed, `.env*` ignored except example; dev-only ephemeral session secret when unset | `.env.example`, `.gitignore`, `lib/auth.js` |
| SSRF prevention (Phase 5) | URL scheme allow-list, credentials rejected, DNS resolution, private/loopback/link-local/metadata ranges blocked before network access, redirect following opt-in and bounded, response bodies never read | `lib/analysis/url.js`, URL tests (127.0.0.1, 10.0.0.5, 169.254.169.254) |
| Analysis ownership (Phase 5) | History/detail/delete queries are scoped to the session user; admin-only override; cross-user access returns 404 | API tests |

## Implemented (Phase 8 — Security & performance)

| Control | Implementation | Evidence |
|---|---|---|
| Security headers (all responses) | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` on every JSON API response; same headers plus document-level CSP on HTML pages via `next.config.mjs` `headers()` | `lib/errors.js` `SECURITY_HEADERS`/`withSecurityHeaders`; `next.config.mjs`; tests/security-headers.test.js; live curl against `next start` |
| Content Security Policy | `default-src 'self'`, `script-src 'self' 'unsafe-inline'` (required for Next.js bootstrap scripts), `unsafe-eval` only in development, `style-src 'self' 'unsafe-inline'` (Framer Motion runtime styles), `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests` | `next.config.mjs` `headers()` |
| HSTS | `Strict-Transport-Security: max-age=31536000; includeSubDomains` when `NODE_ENV=production` | `next.config.mjs`; live curl against `next start` |
| Upload hardening | Uploads re-encoded through sharp (EXIF/metadata stripped, polyglots neutralized, full decode verified), magic-byte + size checks, 4096px dimension and 16MP pixel caps, mode 0o600, outside `public/`, ownership enforced on read/delete | `lib/uploads.js` `sanitizeImage`/`saveUpload`; tests/uploads.test.js |
| SSRF re-test | URL scheme allow-list, embedded credentials rejected, decimal/bare hostnames rejected, DNS-resolved addresses checked against private/loopback/link-local/metadata ranges (IPv4/IPv6/IPv4-mapped), redirect targets re-validated, bounded redirect following opt-in | `lib/analysis/url.js`; tests/url-security.test.js (13 SSRF cases) |
| Query/index review | Collection indexes match query patterns (user+time, status, category, fingerprint, unique domain/email/slug); TTL on sessions; no cross-collection ad-hoc queries | `lib/db.js` `INDEXES` |
| Lazy imports | `mongodb` native module loaded only when `MONGODB_URI` configured; `sharp` loaded only inside image-normalization/upload paths; `tesseract.js` dynamic import already in place | `lib/db.js`, `lib/uploads.js`, `lib/analysis/image.js` |

## Planned / known limitations

- Multi-instance rate limiting via a shared store (current limiter is per-process) — documented limitation.
- CSP allows inline scripts because Next.js emits bootstrap scripts; `'unsafe-eval'` is development-only. For stricter production CSP, use per-request nonces or build-time SRI and account for the app's static/PPR rendering.
- CSP `style-src` includes `'unsafe-inline'` because Framer Motion injects animation styles at runtime.

## Known limitations (data & ops)

- The development file backend stores plaintext JSON under the git-ignored `.data/` directory. It is selected only when MongoDB is not configured and must never be used in production.
- `SESSION_SECRET` must be set in production; the app refuses to start session handling without it.
- A low heuristic score is not a security guarantee; the UI labels results accordingly.
