# Security & privacy architecture (F)

## Isolation from other apps in the same Supabase project
* Own schema `birth_intel`; nothing is created in `public`, no triggers/functions on `auth.users`.
* Own session cookie name; account deletion calls `birth_intel.delete_my_data()` which removes only this app's rows.
* Verified by `tests/integration/rls.test.ts` against a database that already contains another app's tables.

## Admin
* `/admin` requires a signed-in user whose `birth_intel.profiles.role = 'admin'` (checked via RLS on the user's own row);
  admin data access then uses the service role server-side. Every admin action is written to `audit_logs`.
* Bootstrap: emails in `ADMIN_EMAILS` are promoted on sign-in. The last admin cannot be demoted.

## Data protection
* **RLS everywhere.** Owners read their own profiles, runs, results, reports, orders, jobs.
  Users can write only `birth_profiles` and `user_preferences`; everything else is written
  server-side with the service role **after** an ownership check through the user client.
* **Role escalation** blocked by a trigger (`prevent_role_escalation`); admin checks use the
  `is_admin()` SECURITY DEFINER function. Tests: `tests/integration/rls.test.ts`.
* Soft delete for birth profiles; hard delete of the whole account cascades through `auth.users`.
* Sex is optional and only used by methods that require it; nothing is inferred from names or places.

## Secrets
* Service role, AI, search and Maps server keys are read only in `src/config/env.ts`
  (`import "server-only"`). The only browser-visible values are `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_APP_URL`.
* Google Places/Time Zone calls are proxied server-side (`/api/geocode`).

## Share images
* Generated on demand by `POST /api/share-card` (POST keeps birth data out of URLs and logs); nothing is stored.
* Saved profiles are loaded through the RLS-scoped client, so a user can only render their own profiles.
* Cards show a character synthesis only (archetype, trait scores, keywords). They never contain the birth
  date, time, place, zodiac/sidereal signs, Chinese animal, weton or full name — none of which could be
  combined to infer the birth date. An optional first-name/nickname is shown only when switched on.
* Rate limited (30 images/min per user or IP).

## Application hardening
* Zod validation on every route; consistent error envelope; no stack traces to clients.
* In-memory rate limits per IP/user (swap for Upstash/Vercel KV for global limits).
* Security headers (X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy).
* Open-redirect protection in `/auth/callback`; cron protected by `CRON_SECRET` bearer.
* Prompt-injection controls for web content; AI output schema-validated.
