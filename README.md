# FindBack Campus

**Campus lost-and-found smart matching with explainable five-factor scoring and hidden-feature claim verification.**

Built solo for **Cosmo Hacks 2026** (Theme: _Tech for Student & Community Life_, Track: College/University).

- **Live Demo (GitHub Pages):** https://wanderingbrick.github.io/findback-campus/
- **Repository:** https://github.com/WanderingBrick/findback-campus

---

## Problem & Solution

Campus lost-and-found boards usually live inside noisy chat groups or unstructured bulletin lists. Students waste time scanning unrelated posts, while posting identifying item details publicly makes it easy for opportunistic claimants to take someone else's belongings.

**FindBack Campus** solves both problems without requiring a server or account:

1. **Structured reporting:** Lost and found posts capture category, campus location, timestamp, color, brand, and attribute tags (including rare distinguishing marks).
2. **Explainable five-factor matching:** Opposite-kind reports are scored deterministically from `0` to `100`, with a plain-English explanation for every factor and explicit guardrail caps to prevent false positives.
3. **Hidden-detail claim verification:** Found reports store a private detail, a verification question, accepted answers, and handover instructions separately from public fields. Handover details stay out of the DOM until a claimant answers correctly. Three consecutive wrong answers lock attempts on that item for 10 minutes.

---

## Key Features

- **Campus Feed & Ranked Search (`/`):** Live overview metrics (open posts, high-match pairs, returned items computed directly by the matching engine), Lost/Found switching, category/location/time filters, and similarity-ranked keyword search using tokenization, stop-word filtering, coarse stemming, edit distance, and Jaccard overlap.
- **Structured Publish Form (`/publish`):** Switch between _I lost something_ and _I found something_, multi-select + custom attribute tags, field-by-field validation, sticky live public preview (structurally isolated from private fields), and immediate match scoring on submit.
- **Match Detail & Five-Factor Breakdown (`/post/:id`):** Full public item metadata, item lifecycle stepper, threshold filters (`All`, `50+`, `High 70+`), animated horizontal factor bars, expandable plain-English scoring reasons, and cap notices.
- **Hidden-Feature Claim Dialog & Standalone Route (`/claim/:id`):** Shows only the finder question, normalizes answers with synonym mapping and typo tolerance, keeps status `open` on failed attempts, enforces a 10-minute `localStorage`-persisted lockout after 3 misses, and steps status through `open -> matched -> claimed` only upon passing verification.
- **How It Works Page (`/about`):** Visual weight breakdown, privacy architecture explanation, demo data notice with one-click reset, and AI usage disclosure.
- **Responsive, Accessible & Local-First:** Works on desktop and 390px mobile viewports, supports calibrated light and dark themes, adheres to WCAG AA contrast and keyboard focus standards, and persists user reports and lockout state in `localStorage`.

---

## Tech Stack & Rationale

| Layer               | Technology                                                          | Rationale                                                                                                     |
| ------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| UI & Routing        | React 18 + Vite + React Router (`HashRouter`)                       | Fast static bundle; `HashRouter` prevents 404 errors on GitHub Pages refreshes.                               |
| Language            | TypeScript (`strict: true`, `noUncheckedIndexedAccess`)             | Enforces physical type-level separation between `PublicPost` and private `Post` fields.                       |
| Styling             | Tailwind CSS + custom CSS design tokens + local `@fontsource/inter` | Consistent 4px/8px spacing, calibrated light/dark stone palettes, zero external font requests.                |
| State & Persistence | Zustand + `zustand/middleware` (`persist`)                          | Lightweight client state; user posts and verification lockouts stay local to the browser at zero server cost. |
| Testing & Quality   | Vitest + `@vitest/coverage-v8` + ESLint + Prettier                  | Pure domain functions are tested independently with a 90% CI coverage floor.                                  |
| CI / CD             | GitHub Actions -> GitHub Pages                                      | Every push to `main` runs typecheck, lint, format check, unit tests + coverage, build, and deployment.        |

---

## Architecture

The codebase enforces a strict four-layer separation with zero business logic inside React pages:

```text
+-------------------------------------------------------------------+
| Pages & UI Components  (src/pages/, src/components/, src/i18n/)   |
|  - Composition, accessibility, formatting, theme toggle           |
|  - Public views consume ONLY `PublicPost` via `toPublicPost()`    |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| State Layer  (src/store/)                                         |
|  - postStore.ts         Zustand + localStorage (`posts`)          |
|  - verificationStore.ts Zustand + localStorage (locks & verified) |
|  - themeStore.ts        Zustand + localStorage (light/dark)       |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| Pure Domain Layer  (src/domain/)  — ZERO UI / Clock / I/O imports |
|  - types.ts        Core models (`PublicPost` omits private fields)|
|  - privacy.ts      `toPublicPost()` explicit field copy           |
|  - similarity.ts   Tokenize, stop words, stem, Jaccard, edit dist |
|  - geo.ts          Haversine great-circle distance (meters)       |
|  - matching.ts     Five-factor `scoreMatch()` & `rankMatches*()`  |
|  - search.ts       Filters, similarity-ranked search, metrics     |
|  - publish.ts      Draft validation, isolated preview & builder   |
|  - verification.ts Normalize, synonyms, fuzzy match, lockout      |
|  - stateMachine.ts Explicit status transition matrix              |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| Static Data & Constants  (src/data/)                              |
|  - locations.ts  8 illustrative campus locations & coordinates    |
|  - demoPosts.ts  8 preloaded DEMO posts (4 lost, 4 found)         |
|  - constants.ts  Categories, emojis, suggested attributes/colors  |
+-------------------------------------------------------------------+
```

### Explicit Item State Machine

All status updates pass through `src/domain/stateMachine.ts`. Invalid transitions (such as `open -> claimed` directly, `returned -> open`, or `closed -> claimed`) are rejected:

```text
open --(confirmMatch)--> matched --(verifyClaim)--> claimed --(completeHandover)--> returned
open / matched --(close)--> closed
```

When a user opens Claim and enters a wrong answer, status remains `open` so false attempts do not pollute match data. Only when verification passes does the application layer execute `open -> matched` followed by `matched -> claimed`.

---

## Five-Factor Scoring Rules

`scoreMatch(lost, found, context)` returns `{ total, level, breakdown, caps }`:

| Factor          | Max Points | Rule / Formula                                                                                                                                                                                                                                  | Guardrails                                                                 |
| --------------- | ---------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Category**    |         30 | Same category = `30`; related pair (`bag`/`clothing`, `bag`/`documents`) = `10`; unrelated = `0`                                                                                                                                                | Different categories cap total score at **49** (`low`).                    |
| **Location**    |         20 | Same campus spot = `20`; same building, different zone = `14`; different buildings = `min(13, round(20 * exp(-distanceMeters / 800)))`                                                                                                          | Cross-building score never exceeds `13` (always below same-building `14`). |
| **Time window** |         20 | Found `0–48 h` after loss = `20`; `48 h–7 days` decays linearly to `8`; `>7 days` = `3`; found earlier than lost = `0`                                                                                                                          | Time contradiction caps total score at **39** (`low`).                     |
| **Attributes**  |         20 | Tag Jaccard `× 10` + stop-word-free stemmed title/description Jaccard `× 6` + exact color (`+2`) + exact brand (`+2`)                                                                                                                           | Lists matched tags and shared wording in plain English.                    |
| **Unique mark** |         10 | Both list a matching rare mark (`sticker`, `scratch`, `engraving`, `charm`, `tape`, `dent`, `crack`, `stain`, `patch`, `keychain`, `ribbon`, `initials`) = `10`; neither or only one side lists a mark = `4` (neutral); conflicting marks = `0` | Uses public attribute tags only; hidden details never affect scoring.      |

- **Match levels:** `70–100` = **High**, `50–69` = **Medium**, `0–49` = **Low**.

---

## Privacy & Verification Design

- **Physical type isolation:** `verification` (`hiddenDetail`, `question`, `acceptedAnswers`) and `handoverInfo` live only on `Post` (found posts) and are omitted from `PublicPost`. Every list card, detail view, live publish preview, keyword search index, and matching function accepts only `PublicPost`.
- **Answer verification:** Inputs are normalized (Unicode NFKC, lowercase, punctuation stripped, whitespace collapsed, synonym mapping such as `kitty -> cat`, `kitten -> cat`, `puppy -> dog`, `grey -> gray`, `colour -> color`). Exact normalized matches always pass. Edit distance `<= 1` is allowed only when both strings are at least 4 characters long and contain no digits, preventing short-word or numeric ID guessing.
- **Brute-force protection:** Three consecutive wrong answers on the same item store a `lockedUntil` timestamp (`now + 10 minutes`) in `localStorage`. Lockouts survive page refreshes and refuse even correct answers until the timer expires.

---

## Running Locally

Requires **Node.js 20+** (tested on Node 22).

```bash
git clone https://github.com/WanderingBrick/findback-campus.git
cd findback-campus
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck      # TypeScript strict check (tsc --noEmit)
npm run lint           # ESLint static analysis
npm run format:check   # Prettier formatting check
npm run test:coverage  # Vitest unit suite + v8 domain coverage (>= 90% enforced)
npm run build          # Production static bundle in dist/
```

Current test suite: **11 test files, 189 unit tests**, with **99.79% statement / 98.68% branch / 100% function / 99.79% line** coverage across `src/domain/`.

---

## Demo Data & Scope Disclosure

- **Demo data:** The 8 preloaded campus posts (4 lost, 4 found) are sample records clearly marked with a dashed `DEMO` badge. The flagship storyline pairs a lost black folding umbrella at _Library 3F Study Area_ with a found umbrella at _Library Service Desk_ (90/100 High match; verification answer: `cat` or `kitty`). You can reset demo data and claim locks anytime on the **How it works** page.
- **No unintegrated services claimed:** Matching and keyword search run entirely client-side using deterministic rules (no LLM APIs). Campus coordinates are illustrative values for relative Haversine distance only (no live GPS or map tile service). There is no backend database, authentication server, or push notification service; all data stays in your browser's `localStorage`.

---

## AI Tool Usage Disclosure

In accordance with Cosmo Hacks 2026 rules, AI coding assistants were used during development of this solo submission to assist with project scaffolding, TypeScript/React implementation, unit test drafting, UI polish checks, and documentation editing. All project requirements, domain scoring weights, privacy isolation constraints, test assertions, and end-to-end verification passes were explicitly directed, reviewed, and validated locally.
