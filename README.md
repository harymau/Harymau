# Birth Intelligence

> **Bahasa Indonesia:** platform analisis kelahiran berbasis riset — 14 sistem dihitung presisi,
> **Kesimpulan & Gambaran Karakter**, kartu **Story** yang aman dibagikan (tanpa data pribadi),
> tampilan glassmorphism gelap, dan **panel admin** di `/admin`. Aman dipasang di proyek Supabase
> yang sudah dipakai aplikasi lain (schema terpisah `birth_intel`). Lihat `docs/deployment.md`.

**Your Birth Data. Multiple Traditions. One Intelligent Profile.**

A research-oriented personal birth analysis platform. Enter birth data once and get
deterministic, versioned calculations across 14 documented systems, researched references,
clearly labelled AI synthesis, and shareable PNG cards for social media — all free.

> Symbolic interpretations are cultural material, not scientific findings or predictions.
> Nothing here is medical, financial, legal or psychological advice.

## Features

* **Calculation engine (no AI involved)** — Western astrology (Placidus/Whole Sign, aspects,
  retrogrades), Jyotish (Lahiri, nakshatra, Vimshottari, D9), BaZi (solar terms, hidden stems,
  Ten Gods, luck pillars), Chinese lunisolar calendar & zodiac, Zi Wei Dou Shu (partial),
  Feng Shui Kua, Nine Star Ki, Human Design (experimental), Pythagorean & Chaldean numerology,
  Abjad/Gematria (script names only), Javanese weton & wuku, Maya calendar, Tarot birth cards,
  Moon phase.
* Historical time zones, estimated-time sensitivity (±60 min), data-completeness score,
  cached runs keyed by input + engine/module versions.
* **Dashboard** with sidebar navigation, ⌘K command palette, profile pages with charts
  (chart wheel, South-Indian charts, four pillars, Zi Wei palace grid, Kua compass, Lo Shu,
  BodyGraph), yearly cycles for any year, cross-system & multi-profile comparison,
  research center, systems matrix, settings.
* **Reports** — 17 sections, every statement labelled CALCULATED / TRADITIONAL / SYNTHESIS /
  SPECULATIVE / UNVERIFIED with a citation register; background job with real step log.
* **Share as image** — PNG cards for Instagram/WhatsApp Stories (9:16), feed posts (4:5, 1:1)
  and link previews (1.91:1), generated server-side with `next/og`; download or native share on
  mobile. Only calculated values appear; birth date/time/city are hidden unless switched on.
* **Research engine** — Brave/Tavily/Google CSE/SerpAPI with fallback, robots.txt, A–F source
  classification, short extracts only, link monitoring.
* **AI provider abstraction** — Claude (default), Gemini, OpenAI; output schema-validated,
  fabricated citations removed.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — works without any keys in demo mode
npm run dev                  # http://localhost:3000
npm test                     # 88 unit + RLS/isolation integration tests
npm run build
```

Without credentials you get the free calculator, demo dashboard and share images. See
[`docs/deployment.md`](docs/deployment.md) to connect Supabase, Google, AI and search.

## Documentation

| Doc | Contents |
|---|---|
| [architecture.md](docs/architecture.md) | System architecture, ERD, libraries, phases, MVP |
| [calculations.md](docs/calculations.md) | Per-system methods, validation status, fixture |
| [research-methodology.md](docs/research-methodology.md) | Research workflow, provider comparison |
| [security.md](docs/security.md) | RLS, secrets, share-image privacy |
| [deployment.md](docs/deployment.md) | Supabase, Google, Vercel |
| [cost-estimation.md](docs/cost-estimation.md) | Infrastructure and API costs |

## Project layout

```
src/app            pages (marketing, dashboard) and API route handlers
src/modules        calculation modules + engine, registry, yearly analysis
src/services       astronomy, timezone, geocoding, research, ai, report, share (PNG cards)
src/jobs           report pipeline (step runner)
src/lib            supabase clients, data access, validation, security helpers
supabase/          migrations + seed
tests/             unit, integration (RLS via PGlite), e2e (Playwright)
docs/              documentation
```

## API

`POST/GET /api/birth-profiles`, `GET/PATCH/DELETE /api/birth-profiles/:id`,
`POST /api/calculations`, `GET /api/calculations/:id`, `POST/GET /api/research`,
`GET /api/research/:id`, `POST/GET /api/reports`, `GET /api/reports/:id`,
`POST /api/reports/:id/advance`, `POST /api/share-card` (PNG),
`GET /api/systems`, `GET /api/sources`,
`GET /api/geocode`, `GET /api/yearly`, `PATCH /api/settings`, `DELETE /api/account`.
All responses use `{ ok, data }` / `{ ok: false, error: { code, message } }`.
