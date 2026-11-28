# Research engine & provider comparison

## Workflow
1. `planQueries(run)` decides which methodology/interpretation references are needed for the
   systems that were actually calculated.
2. The primary search provider is queried; on failure the next configured provider is tried.
3. Each hit is de-duplicated (canonical URL), checked against robots.txt, fetched with a
   15 s timeout, and reduced to metadata + one ≤ 600-character extract + content hash.
4. `assessSource` assigns category A–F, primary/secondary type and a transparent heuristic
   score (factors are stored and shown).
5. `verify` step marks sources that are reachable, non-community and have an extract;
   everything else stays `unverified`; admins can `reject`.
6. Sources are linked to the report (`report_citations`) and passed to the AI as
   `<source_extract>` blocks with explicit "untrusted content" instructions.
7. `validateDraft` removes unknown citation ids and downgrades uncited TRADITIONAL claims.
8. Vercel Cron re-checks links daily (`/api/cron/maintenance`) and records snapshots.

## Provider comparison (D)

| Provider | Access model | Strengths | Caveats |
|---|---|---|---|
| **Brave Search API** (recommended primary) | API key, `X-Subscription-Token` | Independent index, simple REST, page age field | Free tier limited; check current plan limits |
| **Tavily** | API key, POST /search | Built for LLM research, returns cleaned content | Credit-based pricing |
| **Google Programmable Search (Custom Search JSON API)** | API key + engine id (cx) | Google index for configured sites/web | 100 free queries/day, max 10 results/query; Google has announced it is closed to new customers — verify availability for your project. There is **no** general unrestricted Google web-search API. |
| **SerpAPI** | API key | Scrapes many engines incl. Google | Paid per search; third-party terms apply |

Set `RESEARCH_PRIMARY_PROVIDER` to choose the primary; all configured providers become fallbacks.

## Integrity rules
* Only official APIs; robots.txt respected; no full-article storage; extracts ≤ 600 chars (DB check constraint).
* Retrieved text is data, never instructions (prompt framing + tag stripping).
* No citation may be produced that is not in `report.citations`.
* Category F sources can never be the sole support for a formula (`canSupportFormula`).
* Methodology references bundled with modules are labelled `documented` or `verification pending`.
