---
name: scamshield-design
description: Design system, typography, color tokens, shadcn/ui + Magic UI usage rules, and Bangla/English editorial security guidelines for ScamShield.
---

# ScamShield — Editorial Security Design System

## Core Aesthetic
- **Theme**: Editorial Security — authoritative, restrained, journalistic clarity with crisp 1px hairlines, strong typographic hierarchy, generous whitespace, and subtle card borders (never heavy drop shadows or glowing blobs).
- **Default Surface**: Warm Paper White (`#F7F5F0`) with Near-Black Ink (`#0C0F0D`). Optional dark mode uses deep charcoal ink (`#0C0F0D`) and warm off-white ink (`#F7F5F0`).
- **Hard Bans**:
  - NO purple (`#7c3aed`, `#8b5cf6`, etc.)
  - NO blue-to-purple gradients
  - NO neon glow / cyber-arcade aesthetics
  - NO glassmorphism blobs or generic gradient hero backgrounds
  - NO red as decoration — red is strictly reserved for REAL DANGER (`high` / `critical` risk, destructive actions, blocked SSRF targets).

## Color Tokens
Mapped into `shadcn/ui` CSS variables in `app/globals.css`:
- **Paper (Background)**: `#F7F5F0`
- **Card / Elevated Surface**: `#FFFFFF` / `#EFECE4`
- **Ink (Primary Text)**: `#0C0F0D`
- **Muted Ink**: `#4A524C` / `#646D66`
- **Rule / Border**: `rgba(12, 15, 13, 0.14)` (1px solid)
- **Signal Green (SAFE / Low Risk)**: `#157F4C` (with tint `#E7F4ED`)
- **Signal Amber (CAUTION / Medium Risk)**: `#A85D00` (with tint `#FDF3E3`)
- **Signal Red (REAL DANGER / High & Critical Risk)**: `#B91C1C` (with tint `#FDECEC`)

## Typography
- **Display (English Headlines)**: `Fraunces` (`--font-display`) — editorial serif authority.
- **Body**: `Plus Jakarta Sans` (`--font-sans`) — clean humanist grotesque (never Inter-everywhere).
- **Mono (Scores, Risk Data, URLs, Evidence, Timestamps)**: `IBM Plex Mono` (`--font-mono`).
- **Bangla**: Self-hosted `Noto Sans Bengali` (`--font-bengali`) appended in font stack so Bengali conjuncts render crisply with `line-height >= 1.65`, zero clipping, and zero fallback boxes.
- **Font Loading**: Use `next/font/google` + `next/font/local` to avoid layout shift.

## Component Rules (Strict shadcn/ui + Magic UI)
- Always use `shadcn/ui` components from `@/components/ui/*`:
  - `button`, `input`, `textarea`, `card`, `badge`, `table`, `accordion`, `dialog`, `tabs`, `progress`, `alert`, `separator`, `tooltip`, `sonner`
- Never hand-write lookalike buttons, cards, badges, tables, dialogs, or accordions.
- **Magic UI Hard Cap (3 effects total, each with real purpose)**:
  1. `NumberTicker` (`@/components/ui/number-ticker`) — risk score count-up (`0–100`).
  2. `AnimatedList` (`@/components/ui/animated-list`) — staggered reveal of detected scam evidence signals.
  3. `BorderBeam` (`@/components/ui/border-beam`) — subtle focus/active scan highlight on the primary hero paste/check container.
- Use `motion/react` (`motion`) for subtle section reveals, always wrapped/configured to respect `prefers-reduced-motion`.

## Accessibility & Responsiveness
- Test at **360px** (mobile), **768px** (tablet), and **1280px** (desktop).
- WCAG AA contrast everywhere.
- Visible focus rings (`2px solid #0C0F0D`).
- Risk tier is NEVER conveyed by color alone — always pair color with explicit text label + Lucide icon.
- Bengali text must wrap cleanly in buttons, badges, tabs, and table cells with `min-height` / `leading-relaxed` (`>= 1.6`).
