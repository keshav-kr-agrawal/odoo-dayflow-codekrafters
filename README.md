# 🌿 Dayflow — Enterprise HR & Workforce Management Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.3-black?logo=next.js)](https://nextjs.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle)](https://orm.drizzle.team/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38BDF8?logo=tailwindcss)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-14%20Passed-brightgreen)](https://vitest.dev/)

**Dayflow** is a modern, high-performance HR Management System (HRMS) built for enterprise workforce management, automated payroll, real-time attendance tracking, and immutable leave ledger auditing.

---

## 🚀 Key Features

### 🏢 Employee Self-Service
- **Today Dashboard**: Live shift status tracking, leave balance stat chips, and quick action shortcuts.
- **Real-Time Attendance**: Clock in/out with automatic work duration calculations and regularisation requests.
- **Time Off Requests**: Submit leave requests (Casual, Sick, Earned, Comp-off) with instant policy validation.
- **Itemized Payslips**: View monthly breakdown of earnings, deductions, gross pay, and net pay.
- **Employee Profile**: Personal employment history, designation timeline, and manager hierarchy.

### 🛡️ HR Administration & Compliance
- **Role-Based Access Control (RBAC)**: Hierarchical permissions (`employee` $\rightarrow$ `manager` $\rightarrow$ `hr_officer` $\rightarrow$ `admin`).
- **Append-Only Ledger**: Immutable database rules (`ledger_no_update`, `ledger_no_delete`) enforcing audit integrity.
- **Policy Engine**: Configurable accrual methods (Fixed/Prorated), carry-forward caps, and negative deficit rules.
- **Automated Payroll**: Initiate, lock, and process monthly payroll runs with headcount summary calculation.
- **Background Job Outbox**: Outbox drain queue powered by `pg_cron` for webhooks and automated background jobs.

---

## 🏗️ Architecture & Tech Stack

```
           ┌─────────────────────────────────────────┐
           │        Next.js 16 (Turbopack)           │
           │      App Router & Server Actions        │
           └────────────────────┬────────────────────┘
                                │
                 ┌──────────────┴──────────────┐
                 ▼                             ▼
       ┌───────────────────┐         ┌───────────────────┐
       │   Supabase Auth   │         │    Drizzle ORM    │
       │    JWT Claims     │         │ PostgreSQL Pooler │
       └───────────────────┘         └─────────┬─────────┘
                                               │
                                               ▼
                                     ┌───────────────────┐
                                     │  Supabase Cloud   │
                                     │ PostgreSQL + RLS  │
                                     └───────────────────┘
```

- **Framework**: Next.js 16.3.2 (App Router & Turbopack)
- **Database**: PostgreSQL (Hosted on Supabase)
- **ORM**: Drizzle ORM `0.45` & Drizzle Kit `0.31`
- **Auth**: Supabase SSR (`@supabase/ssr`) with automatic tenant/employee auto-provisioning
- **Testing**: Vitest (`vitest run`) for ledger calculations & golden fixtures
- **Styling**: TailwindCSS v4 with custom enterprise design tokens

---

## ⚡ Quick Start

### 1. Prerequisites
- Node.js `>= 20.0.0`
- npm `>= 10.0.0`

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/keshav-kr-agrawal/odoo-dayflow-codekrafters.git
cd odoo-dayflow-codekrafters

# Install dependencies
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory:

```env
# Supabase Connections
DATABASE_URL="postgres://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres"
DIRECT_URL="postgres://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Supabase Auth Credentials
NEXT_PUBLIC_SUPABASE_URL="https://[ref].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# Outbox Job Secret
JOBS_DRAIN_SECRET="your-32-byte-hex-secret"
```

### 4. Database Migrations
Apply Drizzle table migrations to your database:
```bash
npm run db:migrate
```

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Testing & Verification

Run the automated test suite covering ledger calculations, golden fixtures, and property rules:

```bash
# Run unit tests
npm run test

# Run production build check
npm run build
```

---

## 📂 Project Structure

```
├── drizzle/              # Drizzle SQL migration files
├── src/
│   ├── app/
│   │   ├── (app)/        # Protected application routes (Dashboard, Requests, Team, etc.)
│   │   ├── (auth)/       # Auth pages (Sign-in, Sign-up, MFA)
│   │   └── api/          # REST endpoints & outbox drain handlers
│   ├── components/       # Enterprise UI components (StatChip, Badge, Card, Sidebar)
│   ├── db/
│   │   └── schema/       # Drizzle schema definitions (Employees, Ledger, Payroll, etc.)
│   └── lib/              # Auth provisioner, policy evaluator, & DB connection pool
├── supabase/             # Supabase SQL scripts (auth-hook, rls-policies, setup-cron)
└── DEPLOY.md             # Complete step-by-step production deployment guide
```

---

## 📄 License

Licensed under the [MIT License](LICENSE).
