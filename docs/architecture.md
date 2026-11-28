# Birth Intelligence — Architecture

> Research-oriented personal birth analysis platform. Calculations are deterministic and
> reproducible; interpretations are labelled and traceable to sources.

## A. System architecture

```
 Browser (Next.js App Router, React 19, Tailwind 4)
   │  public pages · free calculator · dashboard · report viewer
   ▼
 Next.js server (Vercel, Node runtime)
   ├─ proxy.ts ─────────── Supabase session refresh + /dashboard guard
   ├─ Server Components ── read via user-scoped Supabase client (RLS enforced)
   ├─ Route Handlers /api/* (Zod validation, rate limiting, consistent errors)
   │    ├─ calculation engine  (src/modules/*)      ← pure, deterministic, versioned
   │    ├─ report job runner   (src/jobs/report-pipeline.ts)
   │    │     validate → calculate → search → verify → interpret → finalize
   │    ├─ research engine     (src/services/research/*)  Brave | Tavily | Google CSE | SerpAPI
   │    ├─ AI provider layer   (src/services/ai/*)        Claude | Gemini | OpenAI
   │    ├─ payments            (src/services/payments/*)  Midtrans Snap | Stripe Checkout | mock(dev)
   │    ├─ PDF renderer        (src/services/pdf/*)       PDFKit, AES-256 licensed PDFs
   │    └─ geocoding           (src/services/geocoding/*) Google Places (New) | Open-Meteo
   └─ Vercel Cron → /api/cron/maintenance (link checks, stale job leases)
   ▼
 Supabase: Postgres (+RLS) · Auth (Google OAuth, email OTP) · Storage (future: cached PDFs)
```

Design rules

* **Calculation ≠ interpretation.** `src/modules` never calls an LLM; the AI receives finished
  results and may not emit `CALCULATED` statements (enforced in `validateDraft`).
* **Every system is a module** implementing `SystemDefinition` (id, version, requirements,
  methodology, `calculate(ctx)`); adding a system = new module + one line in `registry.ts`.
* **Missing data disables, never defaults.** The engine checks `requires.time/location/sex`
  before calling a module and returns `requires_data`.
* **Reproducibility.** `inputHash = sha256(engine version + input + options + every module@version)`.
  A stored run is reused only when the hash matches, so engine changes invalidate caches.
* **Background work** runs in short, idempotent steps (each < 60 s) with a lease lock,
  optimistic concurrency, 3 retries and a persisted step log shown to the user (no fake %).
  The runner is Vercel-native; Inngest/Trigger.dev can replace `advanceJob` later without
  changing step code (see “Upgrade path”).
* **Two dashboard modes.** *live* (Supabase configured, signed in) and *demo* (no Supabase:
  fictional sample profiles calculated on the fly, read-only).

## B. Entity relationship design

```
auth.users 1─1 profiles (role user|admin)          1─1 user_preferences
auth.users 1─* birth_profiles (soft delete)
birth_profiles 1─* calculation_runs (unique profile+input_hash)
calculation_runs 1─1 calculation_inputs · 1─* calculation_results (unique run+system)
birth_profiles 1─* interpretation_reports *─1 calculation_runs
interpretation_reports 1─* report_versions (full content; server-only)
                       1─* report_sections (is_premium; RLS hides premium until paid)
                       1─* report_citations *─1 research_sources
                       1─1 processing_jobs (idempotency_key report:<id>)
                       1─* orders *─1 products ; orders 1─* pdf_downloads
research_sources *─* research_claims (research_source_claims, extract ≤ 600 chars)
research_sources *─* system_registry (research_systems) · 1─* research_snapshots
system_registry 1─* calculation_systems / calculation_versions / system_methodologies /
                    calculation_validation_cases
operations: audit_logs, usage_logs, api_usage, scheduled_jobs, payment_events (unique provider+event)
```

All keys are UUIDs (identity bigints for append-only logs). See
`supabase/migrations/20261128000001_init.sql`; RLS behaviour is tested in
`tests/integration/rls.test.ts` against an embedded PostgreSQL (PGlite).

## E. Technology & libraries

| Concern | Choice | Licence / note |
|---|---|---|
| Framework | Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript strict | MIT |
| UI | Tailwind CSS 4, shadcn-style primitives (in-repo), lucide-react, Recharts | MIT |
| Ephemeris | **Astronomy Engine 2.1** (VSOP87/ELP-based, ~1′) | MIT. Swiss Ephemeris rejected for AGPL/commercial licence; can be added behind `services/astronomy` |
| Time zones | luxon over ICU/IANA tzdb (historical offsets) | MIT |
| Validation | Zod 4 | MIT |
| DB/Auth | Supabase (`@supabase/ssr`) | Apache-2.0 |
| AI | `@anthropic-ai/sdk` (Claude, default `claude-opus-5-5`, server-side refusal fallback), Gemini & OpenAI via REST | — |
| PDF | PDFKit (AES-256, permissions) | MIT |
| Tests | Vitest, PGlite (RLS), Playwright (e2e) | MIT/Apache |

## G. Development phases (status)

| Phase | Scope | Status |
|---|---|---|
| 1 Architecture | this document, schema, interfaces | ✅ |
| 2 Foundation | Next.js, Tailwind, Supabase SSR auth, migrations, env | ✅ |
| 3 Core calculations | Western, BaZi, Jyotish, Numerology, Kua, Chinese zodiac/lunar calendar, Weton | ✅ tested |
| 4 Advanced | Zi Wei (partial), Human Design (experimental), Nine Star Ki (partial), Maya, Tarot, Abjad/Gematria | ✅ partial where stated |
| 5 Research engine | providers, robots.txt, classification, storage, UI | ✅ needs API key to run |
| 6 AI analysis | provider abstraction, prompt, citation validation | ✅ needs API key to run |
| 7 UI | landing, calculator, dashboard (12 sections), report viewer, ⌘K palette | ✅ |
| 8 Production | build, security headers, cron, docs | ✅ deploy needs credentials |

## J. MVP scope

Included: onboarding with completeness score; 14 modules; cached runs; profile pages with
charts; yearly analysis for any year; cross-system & multi-profile comparison; report job
with research + AI (when configured); paywall with Midtrans/Stripe; password-locked PDF;
research center; settings incl. account deletion.

Deferred: Zi Wei star brightness & annual charts; Human Design cross names and validation;
Nine Star Ki energy star; Javanese lunar (Sultan Agung) calendar; admin moderation UI for
sources; i18n of the interface (reports can already be requested in Bahasa Indonesia).

## Upgrade path for background jobs

`advanceJob(jobId)` executes one step. To move to Inngest: create one function per report
with `step.run(key, () => executeStep(...))` for each entry of `REPORT_STEPS`; keep the
`processing_jobs` table as the progress log. Trigger.dev works the same way.
