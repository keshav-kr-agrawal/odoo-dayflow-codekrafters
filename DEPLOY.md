# Dayflow — Deployment Guide

## What's built (Phases 0–2)

- Next.js 16.3.2 app with full design system (paper palette, Instrument Sans, Geist Mono)
- Append-only ledger schema with DB-level update/delete rules
- Job outbox for background work (drained by pg_cron → /api/jobs/drain)
- Supabase Auth integration with session refresh in proxy.ts
- Custom JWT access token hook (tenant_id, employee_id, role, permissions_version)
- permissions_version revocation path (stale tokens rejected server-side)
- RLS policies for all tables
- Sign-in, Sign-up, MFA setup pages
- 14 unit tests covering ledger fold, golden fixtures, property tests

---

## Step 1 — Create Supabase project

1. Go to https://supabase.com/dashboard → New project
2. **Region:** `ap-south-1` (Bengaluru) — must match Vercel region for <200ms query latency
3. **Enable PITR** immediately after project creation:
   - Settings → Database → Point in Time Recovery → Enable
   - Do this BEFORE any real employee data exists

---

## Step 2 — Get connection strings

From Supabase dashboard → Settings → Database:

- **DATABASE_URL** (for app): Project Settings → Database → Connection string → **Transaction** (port 6543)
- **DIRECT_URL** (for migrations): Connection string → **Direct** (port 5432)
- **NEXT_PUBLIC_SUPABASE_URL**: Project Settings → API → Project URL
- **NEXT_PUBLIC_SUPABASE_ANON_KEY**: Settings → API → anon key
- **SUPABASE_SERVICE_ROLE_KEY**: Settings → API → service_role key (**never expose to browser**)

Generate a drain secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy `.env.local.example` → `.env.local` and fill in all values.

---

## Step 3 — Run migrations

From your local machine (uses DIRECT_URL, not the pooler):

```bash
npm run db:migrate
```

This applies all SQL in `drizzle/` to your Supabase database.

---

## Step 4 — Run Supabase SQL scripts

In Supabase dashboard → SQL Editor, run these files **in order**:

1. **`supabase/auth-hook.sql`** — creates the custom access token function
2. **`supabase/rls-policies.sql`** — enables RLS on all tables

Then in Supabase → Authentication → Hooks:
- Enable **Custom Access Token Hook**
- Function: `auth.custom_access_token_hook`

---

## Step 5 — Append-only ledger enforcement

The drizzle migration generates standard DDL. Add the append-only rules manually in SQL Editor:

```sql
create rule ledger_no_update as on update to ledger_entries do instead nothing;
create rule ledger_no_delete as on delete to ledger_entries do instead nothing;
```

---

## Step 6 — Auth settings

In Supabase → Authentication → Settings:
- **Enable email confirmations**: Yes
- **Site URL**: your Vercel URL (set after deploy)
- **SMTP**: configure your own SMTP (the default Supabase mailer has rate limits)
- **Rate limits**: raise Auth rate limits above defaults (Settings → Auth → Rate Limits)

---

## Step 7 — Deploy to Vercel

1. Push this repo to GitHub
2. Go to https://vercel.com → New Project → import your repo
3. **Framework preset**: Next.js (auto-detected)
4. **Region**: `bom1` (Bombay/Bengaluru) — must match your Supabase region
5. Add all environment variables from `.env.local`:
   - DATABASE_URL
   - DIRECT_URL
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - JOBS_DRAIN_SECRET
6. Deploy

---

## Step 8 — Wire up pg_cron

After your first Vercel deployment, run `supabase/setup-cron.sql` in the Supabase SQL editor. Replace:
- `[YOUR_VERCEL_URL]` with your actual Vercel URL (e.g. `dayflow.vercel.app`)
- `[YOUR_JOBS_DRAIN_SECRET]` with the value from your env vars

This schedules the outbox drain to fire every minute.

---

## Step 9 — Verify

Test these endpoints:

```bash
# Drain route — should return 401 without secret
curl https://your-app.vercel.app/api/jobs/drain -X POST

# Drain route — should return 200 with empty results
curl https://your-app.vercel.app/api/jobs/drain \
  -X POST -H "X-Jobs-Secret: your-secret"
# Expected: {"processed":0,"dead":0,"errors":[]}
```

Then:
1. Open the app → sign up → check email → confirm → sign in
2. HR/Admin accounts: go to /mfa to set up TOTP

---

## Checklist

- [ ] Supabase project created in ap-south-1
- [ ] PITR enabled
- [ ] `.env.local` filled in
- [ ] `npm run db:migrate` succeeded against DIRECT_URL
- [ ] auth-hook.sql and rls-policies.sql ran in SQL editor
- [ ] Append-only rules added: `ledger_no_update`, `ledger_no_delete`
- [ ] Custom access token hook registered in Supabase Auth
- [ ] Vercel deployment succeeded with all env vars
- [ ] Vercel region set to bom1
- [ ] setup-cron.sql ran with real Vercel URL
- [ ] Drain route returns 200 via Vercel URL
- [ ] Sign-up → email confirm → sign-in flow works
- [ ] MFA setup works for hr_officer/admin accounts
