# CashRoute (Netlify + Supabase edition)

Same app as before — self-signup, wallet addresses, passkey-authorized transfers,
transaction history — rebuilt to run on Netlify:

- **Frontend:** static HTML/CSS/JS in `public/` (unchanged from before)
- **Backend:** Netlify Functions — one small serverless function per API route, in `netlify/functions/`
- **Database:** Supabase Postgres, accessed directly from the functions via a pooled connection (not through Supabase's client SDK, since these functions connect straight to Postgres with your own credentials — nothing here is exposed to the browser)

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project. Pick any name/region, set a database password (save it, you'll need it).
2. Once it's created, go to **SQL Editor → New query**, paste in the contents of `supabase-schema.sql` from this folder, and run it. This creates the `users` and `transactions` tables.
3. Go to **Project Settings → Database → Connection string**. Choose the **Connection pooling** tab (not the direct connection) and copy the URI — it looks like:
   ```
   postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-xxxxx.pooler.supabase.com:6543/postgres
   ```
   Replace `[YOUR-PASSWORD]` with the database password from step 1. This pooled connection string is important — it's built for exactly this kind of serverless, many-short-lived-connections usage.

## 2. Deploy to Netlify

1. Push this whole folder to a GitHub repo.
2. On [netlify.com](https://netlify.com) → Add new site → Import from GitHub → select the repo. Netlify should auto-detect the settings from `netlify.toml` (publish directory `public`, functions directory `netlify/functions`).
3. Before deploying, go to **Site configuration → Environment variables** and add:
   - `DATABASE_URL` — the pooled connection string from step 1 above
   - `JWT_SECRET` — any long random string (don't leave this unset — the code falls back to an insecure default)
4. Deploy. You'll get a `*.netlify.app` URL — test signup/login/transfer there first.

## 3. Connect your domain

**Site configuration → Domain management → Add a domain.** Netlify will show you either
nameservers to point your domain at, or a DNS record to add at your registrar. Either way,
HTTPS is issued automatically once it's connected.

## How the pieces fit together

- `netlify.toml` maps each `/api/...` path to its matching function (e.g. `/api/auth/login` → `netlify/functions/auth-login.js`).
- Each function is a small standalone handler — no shared server process, each one opens what it needs from the connection pool and returns a plain JSON response.
- `netlify/functions/utils/db.js` holds one reused connection pool across warm invocations.
- `netlify/functions/utils/auth.js` holds the shared helpers (JWT signing/verification, response formatting, wallet address generation).
- The transfer function (`wallet-transfer.js`) runs the balance update inside a real Postgres transaction with row locking (`SELECT ... FOR UPDATE`), so two simultaneous transfers can't corrupt a balance.

## Local testing before deploying

Install the [Netlify CLI](https://docs.netlify.com/cli/get-started/) (`npm install -g netlify-cli`),
then from this folder:

```bash
npm install
netlify dev
```

This runs the functions and static site locally (usually `http://localhost:8888`), using a
`.env` file for `DATABASE_URL` and `JWT_SECRET` (create one locally — it's gitignored).

## Notes

- New accounts start with ₹10,000 fake balance for testing — change `STARTING_BALANCE_PAISE` in `netlify/functions/utils/auth.js` to adjust.
- This connects directly to Postgres with a trusted server-side credential (`DATABASE_URL`), so Supabase's Row Level Security doesn't come into play here — it only applies to access through Supabase's public API/client libraries, which this project doesn't use. Never expose `DATABASE_URL` to the browser.
