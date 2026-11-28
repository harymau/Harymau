# Setup & deployment

## 1. Local development
```bash
npm install
cp .env.example .env.local     # fill what you have; everything is optional
npm run dev                    # http://localhost:3000
npm test                       # unit + RLS integration tests (no network needed)
```
Without Supabase variables the dashboard runs in **demo mode** (fictional profiles, read-only).

## 2. Supabase
1. Create a project → copy *Project URL*, *anon key*, *service_role key* to env.
2. Apply schema: `supabase link --project-ref <ref>` then `supabase db push`
   (or paste `supabase/migrations/*.sql` then `supabase/seed.sql` in the SQL editor).
3. Auth → Providers → **Google**: add the OAuth client id/secret from Google Cloud
   (Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`).
4. Auth → URL configuration: Site URL = your domain; add `https://<domain>/auth/callback`
   and `http://localhost:3000/auth/callback` to Redirect URLs.
5. Optionally make yourself admin: `update profiles set role='admin' where id='<uuid>';`

## 3. Google Cloud (optional)
* OAuth consent screen + OAuth client (Web) for Google sign-in.
* Enable **Places API (New)** and **Time Zone API**; create a server key restricted to those
  APIs → `GOOGLE_MAPS_SERVER_KEY`. Billing account required.
* Gemini: create a key in Google AI Studio → `GEMINI_API_KEY`.

## 4. Payments
* **Midtrans** (Indonesia: QRIS, e-wallets, VA, cards): set `PAYMENT_PROVIDER=midtrans`,
  `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`. Dashboard → Settings → Configuration:
  Payment Notification URL = `https://<domain>/api/payments/midtrans/webhook`,
  Finish redirect handled automatically.
* **Stripe**: `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, webhook endpoint
  `https://<domain>/api/payments/stripe/webhook` with events `checkout.session.completed`,
  `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
  `checkout.session.expired` → `STRIPE_WEBHOOK_SECRET`.
* **mock** (default): instant unlock for development; refused in production.
* Prices live in the `products` table (IDR, zero-decimal).

## 5. Vercel
1. Import the GitHub repository; framework preset Next.js.
2. Add all variables from `.env.example` (Production + Preview). Set `NEXT_PUBLIC_APP_URL`.
3. `vercel.json` schedules `/api/cron/maintenance` daily; set `CRON_SECRET` (Vercel sends it as
   `Authorization: Bearer`).
4. Use Vercel **Pro** for commercial use. Function max duration is 60 s per step.

## 6. Verification checklist
- `npm test` green; `npm run build` green.
- Sign in with Google → create profile → profile page shows "new run stored".
- Generate report → steps progress → completed.
- Unlock with mock/sandbox → licensed PDF asks for the password shown on the page.
- `curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/maintenance`.
