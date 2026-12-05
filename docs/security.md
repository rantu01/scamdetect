# ScamSathi — Security Controls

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

## Planned / in progress

- Security headers and CSP (`next.config.mjs`) — Phase 8.
- SSRF protections for URL analysis — Phase 5.
- Upload validation, magic-byte checks, non-public storage — Phase 6.
- Admin audit log viewer and usage anomaly detection — Phase 7.
- Multi-instance rate limiting via a shared store (current limiter is per-process) — documented limitation.

## Known limitations

- The development file backend stores plaintext JSON under the git-ignored `.data/` directory. It is selected only when MongoDB is not configured and must never be used in production.
- `SESSION_SECRET` must be set in production; the app refuses to start session handling without it.
- A low heuristic score is not a security guarantee; the UI labels results accordingly.
