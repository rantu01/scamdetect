# ScamShield — Bangla-first scam detection toolkit

ScamShield is a cyber-safety web application that helps people in Bangladesh and Bengali-speaking communities recognize suspicious messages, fake job offers, phishing links, and online fraud. It runs a **transparent, deterministic heuristic engine** and returns an explainable risk score with matched indicators, evidence, and safety recommendations — in English and Bangla.

## What it does

- **Text analysis** — paste a suspicious message (SMS, email, job offer, etc.) and get a heuristic risk score (0–100), risk tier, category, matched indicators, and bilingual recommendations.
- **URL analysis** — submit a link for structure, DNS, and SSRF checks; private/loopback/link-local/metadata targets are blocked before any network access.
- **Screenshot OCR** — upload an image of a message; text is extracted (when OCR is available) and run through the same engine, with a manual paste fallback.
- **Community reports** — report scams with duplicate detection; moderators verify/reject/resolve.
- **Threat intelligence & learning center** — moderator-verified threat records and labelled educational articles (phishing, fake jobs, investment scams, etc.).
- **Dashboards & history** — user analysis history with filters, pagination, and export; admin analytics, user management, moderation, and audit log.

## Design principles

- **Explainable, not a black box.** Every score point is traceable to a named rule; results are labelled a *heuristic assessment*, never a verified fact or calibrated probability.
- **No fabricated data.** Dashboard numbers are real aggregations over stored documents. Demo inputs are fixed and clearly labelled; they are never presented as real incidents.
- **Bangla-first.** Explanations, recommendations, and the self-hosted Noto Sans Bengali font support Bengali text end-to-end.
- **No paid API required.** The rule-based core works offline. AI and URL reputation providers are opt-in via environment variables.
- **Security by default.** HttpOnly SameSite session cookies, bcrypt password hashing, SSRF guards, upload hardening, security headers (CSP/HSTS/X-Frame-Options), rate limiting, and audit logging.

## Tech stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, Framer Motion, Lucide icons, `mongodb` driver + JSON file dev adapter, `bcryptjs`, `jose` (JWT sessions), `zod` validation, `sharp` + `tesseract.js` (OCR), Vitest.

## Getting started

```bash
# install dependencies
npm install

# copy the example env (never commit .env.local)
cp .env.example .env.local

# development server (turbopack default)
npm run dev

# or with webpack (required on platforms without turbopack native bindings, e.g. android/arm64)
next dev --webpack

# open http://localhost:3000
```

### Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start dev server (turbopack) |
| `npm run build` | Production build (turbopack; use `--webpack` where unsupported) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest suite |
| `npm run test:coverage` | Run tests with coverage |

### Environment

See `.env.example` for all variables. Production requires `MONGODB_URI`, `MONGODB_DB`, and `SESSION_SECRET`. `DATA_BACKEND=file` is development-only and must never be used in production.

## Demo (competition)

Five labelled demo scenarios ship with the app and run through the real engine:

1. Fake job offer (`fake_job`)
2. Suspicious OTP message (`otp`)
3. Fake investment opportunity (`investment`)
4. Phishing URL (`phishing_url`)
5. Suspicious shopping offer (`shopping`)

See `demo_guide.md` for a 2–3 minute demo script and `presentation_guide.md` for the presentation walkthrough.

## Project status

Phases 1–9 are complete (audit, architecture, UI foundation, backend foundation, core analysis engine, advanced features, admin & moderator, security & performance, final testing). Phase 10 is competition prep. Honest limitations are documented in `progress.md` and `docs/security.md`.

## License

Private project — all rights reserved unless otherwise noted.
