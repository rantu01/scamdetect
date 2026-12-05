# ScamShield — Demo guide (2–3 minutes)

This guide walks a judge through a live demo end-to-end from a clean state. All demo inputs are **clearly labelled sample strings** and are evaluated by the real analysis engine — nothing is faked and nothing is presented as a real incident.

## Before you start

- `npm install && npm run dev` (or `next dev --webpack` on platforms without turbopack native bindings).
- Open `http://localhost:3000`.
- No API keys are required: the rule-based core works offline.
- Optional: register a free account to persist analyses to history; guest analysis is enabled by default.

## The five demo scenarios

| # | Scenario | What to paste | Expected result |
|---|----------|---------------|-----------------|
| # | Scenario | What to paste | Expected result |
|---|----------|---------------|-----------------|
| 1 | Fake job offer | `Congratulations! You have been selected for a remote job. Pay 500 BDT registration fee to confirm your position. Send your NID and OTP to HR immediately.` | Critical/100, `fake_job_offer`, matched signals: advance_fee, job_offer, otp_request, personal_data_request, urgency_pressure, giveaway_prize |
| 2 | Suspicious OTP message | `অ্যাকাউন্ট সাসপেন্ড হতে যাচ্ছে। আপনার OTP কোড এবং পাসওয়ার্ড এখনই পাঠান অথবা আমার লিংক ক্লিক করে ভেরিফাই করুন: http://bKash-secure-verify.top/login` | Critical/100, `otp_theft`, Bangla explanation, URL indicators (lookalike brand, credential param `otp=confirm`, high-abuse `.xyz` TLD, no HTTPS) |
| 3 | Fake investment | `Guaranteed 30% return every week. Invest now via bKash and get your profit within 24 hours. Limited slots, transfer immediately to secure your place.` | Critical/92, `investment_scam`, matched signals: guaranteed_return, investment_ask, payment_request, urgency_pressure |
| 4 | Phishing URL | `https://bank-of-bangladesh-login.verify-account.xyz/session?otp=confirm` | Critical/86, `phishing`, URL structure flags (lookalike brand, credential params, high-abuse TLD, hyphens, no HTTPS); private-IP targets (e.g. `http://169.254.169.254/`) return 100/critical and are blocked before network access |
| 5 | Suspicious shopping | `Facebook page: 80% off on all smartphones today only. Pay advance delivery charge to this personal number and DM your address. No COD available.` | High/66, `fake_ecommerce`, matched signals: fake_shopping, personal_data_request, social_profile_lure |

## Suggested 2–3 minute script

**0:00–0:30 — Landing page.** Open `/`. Point out the telemetry board (histogram, strip, globe with Bangladesh highlight, gauges), the landing sections, and the language/theme switcher (EN ↔ বাংলা, dark ↔ light). Emphasize: dashboard numbers come from real stored documents, never fabricated counters.

**0:30–1:30 — Text analysis (scenarios 1, 3, 5).** Go to `/check`. Paste each scenario, click Analyze. Show the risk score (0–100), tier badge, category, matched indicators with evidence, and the bilingual explanation. Switch to Bengali for scenario 2 or 5 to show Bangla output. Point out the "heuristic assessment — not a verified fact" disclaimer.

**1:30–2:15 — URL analysis (scenario 4).** Go to `/analyze/url`. Paste the phishing URL. Show structure indicators (lookalike domain, credential parameter `otp=confirm`, `.xyz` TLD, no HTTPS). Then paste `http://169.254.169.254/latest/meta-data` to demonstrate SSRF blocking: score 100/critical, `networkBlocked: true`, rejected before any network access.

**2:15–2:45 — History & learning (optional).** Register/log in, run an analysis, then visit `/dashboard/history` to show the saved record with filters. Visit `/learn` and open an article (e.g. "How phishing works") to show the labelled learning content.

**2:45–3:00 — Honest close.** Reiterate limitations: rule-based heuristic (not AI-certified), OCR is opt-in and can fail (manual paste fallback provided), no paid APIs by default, development file backend is not for production. See `docs/security.md` and `progress.md` for the full honest status.

## Talking points

- "Every point in the score is traceable to a named rule — there's no black box."
- "Results are in English and Bangla, including the self-hosted Bengali font."
- "The core needs no paid API key; AI and reputation providers are opt-in."
- "SSRF targets are blocked before the app ever touches the network."
- "A low score is not a safety guarantee — the UI says so explicitly."

## If something doesn't work

- OCR unavailable → use the manual text paste path (expected; documented limitation).
- URL analysis reaches a private IP → score 100/critical, blocked (this is the intended SSRF guard).
- Build fails with turbopack on android/arm64 → use `next dev --webpack` / `next build --webpack` (documented platform limitation).
