# Cost estimation (H)

Prices change; always confirm on the official pricing pages before launch. Figures below are
planning estimates, not quotes.

| Service | Free usage | When you pay | Notes |
|---|---|---|---|
| Vercel | Hobby plan | **Pro is required for commercial use** (paid reports are commercial) — per-seat monthly fee | Functions here run < 60 s; one daily cron |
| Supabase | Free project (pauses when inactive, small DB) | Pro plan monthly fee for production (no pausing, backups) | Storage of reports is small (JSON); PDFs are generated on demand |
| Google OAuth | Free | — | Configured in Google Cloud console + Supabase Auth |
| Google Places API (New) + Time Zone API | Monthly free usage caps per SKU | Per 1,000 requests beyond caps | Optional: Open-Meteo geocoding fallback is free with no key |
| Search APIs | Brave / Tavily free tiers; Google CSE 100 queries/day | Per 1,000 queries | ~6 queries per report |
| Anthropic Claude (`claude-opus-5-5`) | — | $4 / MTok input, $20 / MTok output | ≈ 15k in + 6k out per report → **≈ US$0.18 per report** |
| Gemini / OpenAI | Provider free tiers vary | Per token | Optional alternatives |
| Background jobs | Built-in runner (no extra service) | Inngest/Trigger.dev only if adopted | — |
| PDF generation | PDFKit in-process | Vercel function time only | ~0.3–1 s per PDF |
| Payments | — | Midtrans per-transaction fee (method-dependent, e.g. QRIS %) / Stripe % + fixed | Deducted from revenue |

## Unit economics (illustrative)
Report price Rp 49.000. Variable costs per sold report: AI ≈ US$0.18, search ≈ 6 queries,
payment fee (QRIS ≈ under 1 %, cards higher), negligible compute. Fixed: Vercel Pro +
Supabase Pro monthly.

## Runs without paid subscriptions
* Calculation engine, free calculator, dashboard demo mode, preview PDFs: **no keys needed**.
* Geocoding via Open-Meteo: free.
* Supabase free tier + Vercel Hobby: fine for development/non-commercial testing.

## Requires billing
Claude/Gemini/OpenAI, search API beyond free tiers, Google Maps beyond caps, payment
gateways (merchant account), and Vercel Pro for a commercial deployment.
