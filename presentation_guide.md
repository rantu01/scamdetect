# ScamShield — Presentation guide

Use this guide to structure a short presentation about ScamShield. It pairs with `demo_guide.md` (live demo) and `README.md` (project overview).

## Suggested deck outline (5–7 minutes)

### 1. The problem (45 s)
- Scams in Bangladesh and Bengali-speaking communities: fake job offers, OTP/password phishing, investment fraud, fake e-commerce.
- Victims often can't tell a real message from a scam, especially in Bangla.
- Existing tools are English-first, black-box, or require paid APIs.

### 2. The solution (60 s)
- ScamShield: a Bangla-first, transparent scam detection toolkit.
- Paste a message or URL → heuristic risk score (0–100), tier, category, matched indicators, evidence, recommendations — in English or Bangla.
- No black box: every score point traces to a named rule.

### 3. Live demo (90–120 s)
- Follow `demo_guide.md` through the five scenarios:
  1. Fake job offer
  2. Suspicious OTP message (Bangla)
  3. Fake investment opportunity
  4. Phishing URL (structure + SSRF block)
  5. Suspicious shopping offer
- Show the telemetry board, history, and learning center briefly.

### 4. How it works (60 s)
- Deterministic rule engine: normalize → extract indicators → weighted scoring → category → bilingual explanation.
- Score = clamp(Σ matched rule weights + verified-intel adjustment, 0, 100).
- Tiers: 0–29 low, 30–59 medium, 60–79 high, 80–100 critical.
- URL safety: SSRF guards block private/loopback/link-local/metadata targets before any network access.
- Optional AI seam (disabled by default); provider output never drives the score alone.

### 5. Safety & honesty (45 s)
- Results are labelled "heuristic assessment — not a verified fact."
- No fabricated data: dashboard numbers are real DB aggregations; demo inputs are clearly labelled samples.
- No paid API required by default.
- Security: HttpOnly SameSite cookies, bcrypt, rate limiting, audit logs, upload hardening, CSP/HSTS headers.

### 6. Status & roadmap (30 s)
- Phases 1–9 complete (final testing done; 129/129 tests passing).
- Phase 10: competition prep (this guide, demo, docs).
- Known limitations documented in `progress.md` and `docs/security.md`.

## Key numbers to mention

- 5 labelled demo scenarios
- 18 detection rules across 12 scam categories
- 4 risk tiers (low/medium/high/critical)
- 0 paid APIs required for the core
- 129 tests passing, lint clean, build passing
- English + Bangla explanations

## Anticipated judge questions

**"Is this AI?"**
- No — it's a deterministic, explainable rule engine by default. An optional AI seam exists but is disabled and never affects scoring.

**"Can it be wrong?"**
- Yes. It's a heuristic, not a verified fact. The UI says so on every result. A low score is not a safety guarantee.

**"Does it work offline / without API keys?"**
- Yes. The rule-based core runs entirely client-side analysis on the server with no external calls. AI and reputation lookups are opt-in.

**"Is Bangla supported?"**
- Yes end-to-end: explanations, recommendations, self-hosted Noto Sans Bengali font, and Bangla UI strings.

**"What about screenshots?"**
- OCR via tesseract.js with graceful fallback to manual text paste if OCR is unavailable.

## Files to reference

- `README.md` — project overview, tech stack, getting started
- `demo_guide.md` — 2–3 minute live demo script with the five scenarios
- `docs/architecture.md` — system architecture
- `docs/security.md` — security controls and limitations
- `docs/database_schema.md` — data model
- `docs/api_status.md` — API contracts
- `progress.md` — honest phase-by-phase status
- `lib/demo-scenarios.js` — the five labelled sample inputs
- `lib/analysis/rules.js` — the 18 detection rules
