# Dayflow — The HRMS Built on Truth

> *Most HR software lets you edit the past. Dayflow doesn't.*

---

## The Problem

Every HR team has a story like this:

> "We approved 8 days of leave. Then someone edited the balance. Now the payslip is wrong. No one knows what actually happened."

Existing HRMS platforms — Zoho People, Darwinbox, GreytHR, BambooHR, Keka — are built on **mutable databases**. Balances are numbers in a cell. Payroll runs overwrite records. Audit logs are afterthoughts bolted on top. When something goes wrong, you can't reconstruct what happened or when.

This isn't a logging problem. It's an **architecture** problem.

---

## The Innovation: A Financial Ledger for HR

Dayflow treats every HR event the way banks treat money — as an **append-only ledger entry**.

```
When leave is approved    → a debit entry is written. Forever.
When payroll runs         → a credit entry is written. Forever.
When a policy changes     → the old version is closed. A new one opens.
When a salary changes     → the old fact is closed. The new one is dated.
```

**Nothing is ever deleted. Nothing is ever edited. Every number can be traced back to the exact event that caused it.**

This is not just an audit log. The ledger *is* the source of truth. Balances are computed by folding over entries — the same way your bank balance is computed from transactions.

---

## What This Unlocks

### 1. Retroactive Corrections Without Data Loss
Someone approved leave on the wrong date? Write a correction entry with a note. The original approval stays. The balance adjusts. You have a complete chain of custody.

### 2. Time-Travel Queries
"What was Priya's leave balance on March 15th?" — answered instantly by replaying entries up to that date. No backups needed. No "we don't track that."

### 3. Payroll You Can Actually Audit
Every payslip is frozen at the moment it's generated. Gross, deductions, LOP days — all linked to the attendance records and salary facts that produced them. A CA can reconstruct any payroll run from first principles.

### 4. Policy Versioning That Doesn't Break History
When you change a leave policy, Dayflow closes the old version and opens a new one with an effective date. Requests made under the old policy stay evaluated under the old rules. No retroactive recomputation surprises.

### 5. Offline-First Attendance
Field teams, factory floors, areas with poor connectivity — check-ins are queued locally and synced automatically when the connection returns. No "please check in online" friction.

---

## How We're Different

| Feature | Dayflow | Zoho People | Darwinbox | GreytHR |
|---|---|---|---|---|
| Append-only ledger | ✅ Core architecture | ❌ Mutable rows | ❌ Mutable rows | ❌ Mutable rows |
| Time-travel balance queries | ✅ Native | ❌ Not possible | ❌ Not possible | ❌ Not possible |
| Policy versioning with history | ✅ Effective-dated | ⚠️ Overwrites | ⚠️ Overwrites | ⚠️ Overwrites |
| Offline check-in | ✅ LocalStorage queue | ❌ Online required | ❌ Online required | ❌ Online required |
| Payroll auditable to source | ✅ Frozen payslips | ⚠️ Partial | ⚠️ Partial | ⚠️ Partial |
| Multi-tenant isolation | ✅ RLS + JWT claims | ✅ | ✅ | ✅ |
| Pure policy evaluator (testable) | ✅ No black-box logic | ❌ | ❌ | ❌ |
| REST API + webhooks | ✅ | ✅ (paid tier) | ✅ (enterprise) | ✅ (paid tier) |
| Open architecture | ✅ Self-hostable | ❌ SaaS lock-in | ❌ SaaS lock-in | ❌ SaaS lock-in |

---

## The Technical Architecture

```
┌─────────────────────────────────────────────────┐
│                   Next.js 15                    │
│  Server Actions │ REST API │ Streaming UI       │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│              Append-Only Ledger                 │
│  ledger_entries → balance_projections           │
│  (DB-enforced: no UPDATE, no DELETE)            │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│         Effective-Dated Fact Store              │
│  employment_facts (salary, designation, dept)   │
│  leave_policies (versioned, never overwritten)  │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│           Supabase + Row Level Security         │
│  Every table: tenant_guard policy               │
│  JWT claims carry tenant_id + role              │
│  Permissions version for instant revocation     │
└─────────────────────────────────────────────────┘
```

**Stack:** Next.js 15 · TypeScript · Drizzle ORM · Supabase (Postgres + Auth) · Tailwind CSS

**No black-box calculations.** The policy evaluator and payroll engine are pure functions — zero I/O, fully unit-tested with golden fixtures. You can read exactly how every number is computed.

---

## What Dayflow Covers

- **People** — Employee profiles, effective-dated salary and designation history
- **Leave** — Configurable policies per leave type, real-time balance, approval workflow, ledger integration
- **Attendance** — Offline-capable check-in/out, regularisation, monthly heatmap
- **Payroll** — Draft → Lock → Process → Frozen payslips; LOP auto-calculated from attendance
- **Policy Engine** — Accrual rules, carry-forward caps, sandwich rule, negative balance → LOP conversion
- **API + Webhooks** — REST endpoints + outbox-backed webhook delivery for integrations
- **CSV Export** — Any resource, any date range, one request

---

## The Market Opportunity

India's SME HRMS market is growing at **14% CAGR**. The 50–500 employee segment is underserved — too small for Darwinbox, too complex for simple tools. These companies:

- Run payroll in spreadsheets because they don't trust their HRMS numbers
- Get surprised by audit findings because there's no paper trail
- Pay per-seat enterprise prices for features they don't need

Dayflow targets this gap: **enterprise-grade data integrity, startup-speed simplicity, transparent pricing.**

---

## The Ask

We're looking for partners who believe that **HR data should be as trustworthy as financial data**.

If you've ever said "I don't know how we got this balance" or "our payroll audit is a nightmare" — Dayflow is built for you.

---

*Built at CodeKrafters · 2026*
