# FindBack Campus

Campus lost-and-found smart matching app built for **Cosmo Hacks 2026** (College/University track, solo submission).

Structured lost and found reports are scored automatically using a deterministic five-factor rule engine. Before handover contact details are revealed, claimants must answer a finder-defined hidden-detail verification prompt to prevent fraudulent claims.

> **Work in progress (Stage 1 — Scaffolding & Design Tokens):** Full matching engine, interactive filters, structured publish form, claim verification with lockout, and GitHub Pages CI are being built sequentially across stages 1–7.

## Core Design Principles

- **Zero backend cost & local privacy:** Pure static client-side web application (React 18 + Vite + TypeScript + Zustand `persist`). User data never leaves the browser.
- **Strict domain/UI separation:** All scoring, text similarity, Haversine distance, verification, and state-machine logic live as pure functions in `src/domain/`.
- **Physical separation of private fields:** `verification` and `handoverInfo` are separated from `publicInfo` at the type level and are never rendered to the DOM until verification passes.
- **Honest rule-based engine:** Matching and keyword search rely on deterministic rules (Jaccard similarity, lightweight stemming, Haversine campus coordinates) rather than claiming unintegrated LLMs or live GPS.

## Architecture (Four Layers)

```text
src/
  domain/      Pure domain logic (zero UI imports): types, similarity, geo, matching, verification, state machine
  store/       Zustand + localStorage persistence
  data/        Demo dataset (explicitly tagged isDemo: true) and campus constants
  components/  Reusable UI primitives adhering to design tokens
  pages/       Route views (Home, Post Detail + Matches, Publish, Claim, About)
  i18n/        Centralized English UI copy
  styles/      Design tokens (tokens.css + designTokens.ts)
```

## Local Development

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Demo Data & AI Usage Disclosure

- All preloaded sample records are clearly marked with a `DEMO` badge and use illustrative campus coordinates.
- Detailed scoring tables, architecture diagram, and full AI tool usage disclosure will be completed in Stage 7.
