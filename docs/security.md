# Security & privacy architecture (F)

## Data protection
* **RLS everywhere.** Owners read their own profiles, runs, results, reports, orders, jobs.
  Users can write only `birth_profiles` and `user_preferences`; everything else is written
  server-side with the service role **after** an ownership check through the user client.
* **Premium content**: `report_versions` (full content) has no user policy; the server redacts
  premium sections unless a paid order exists. `report_sections` RLS hides premium rows until paid.
* **Role escalation** blocked by a trigger (`prevent_role_escalation`); admin checks use the
  `is_admin()` SECURITY DEFINER function. Tests: `tests/integration/rls.test.ts`.
* Soft delete for birth profiles; hard delete of the whole account cascades through `auth.users`.
* Sex is optional and only used by methods that require it; nothing is inferred from names or places.

## Secrets
* Service role, AI, search, Maps server and payment keys are read only in `src/config/env.ts`
  (`import "server-only"`). The only browser-visible values are `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_APP_URL`.
* Google Places/Time Zone calls are proxied server-side (`/api/geocode`).

## Payments
* Midtrans notifications: SHA-512 signature (`order_id+status_code+gross_amount+server_key`)
  verified with timing-safe compare, then **re-checked server-to-server** via the status API.
* Stripe webhooks: `Stripe-Signature` HMAC-SHA256 with 5-minute tolerance.
* Idempotency: `payment_events (provider, event_id)` unique; order updates guarded by `status <> 'paid'`.
* Mock provider is refused in production (`features.payments.mock`).

## Licensed PDFs
* AES-256 (PDF 1.7 ext 3), random per-order user password (~60 bits, unambiguous alphabet),
  owner password derived by HMAC from `PDF_OWNER_PASSWORD_SECRET` + order ref, permissions:
  print yes; copy, modify, annotate, assemble no. Every page carries a licensee watermark.
* Honest limitation: PDF permissions are enforced by compliant readers; they deter but cannot
  technically prevent determined copying — the watermark provides traceability.

## Application hardening
* Zod validation on every route; consistent error envelope; no stack traces to clients.
* In-memory rate limits per IP/user (swap for Upstash/Vercel KV for global limits).
* Security headers (X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy).
* Open-redirect protection in `/auth/callback`; cron protected by `CRON_SECRET` bearer.
* Prompt-injection controls for web content; AI output schema-validated.
