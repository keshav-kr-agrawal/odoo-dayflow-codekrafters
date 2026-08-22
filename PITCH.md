# Dayflow — The HRMS Built on Truth

> *Most HR software lets you edit the past. Dayflow doesn't.*

---

## The Market Reality

India's 2025 Labour Codes rewrote the penalty structure for every employer:

- **PF arrears** now carry 12% annual interest + damages up to 100% of arrears
- **TDS failures** attract 1% per month from the date tax was deductible
- **Wage Code violations** (the new 50% basic rule, 2-day F&F, gratuity after 1 year) now carry penalties **10–50× higher** than the old laws
- A 30–50 employee company making just 3–4 common mistakes faces **₹5–20 lakh annual exposure** across EPFO, Income Tax, ESIC, Labour Department, and State PT Authority

**The single biggest reason statutory audits turn up gaps:** spreadsheet-based and mutable-database HR records. Inspectors from EPFO, labour courts, and IT department increasingly ask one question that no existing HRMS can structurally answer:

> *"Prove to me that this number was correct on that specific date — and that nothing changed it since."*

---

## The Core Issue No One Has Solved

Every HRMS on the market — Zoho People, Darwinbox, GreytHR, Keka — stores HR data in **mutable databases**. Balances are numbers in cells. Payroll runs overwrite records. Salary changes update rows. Audit logs are change-logs written to the same database by the same application.

This means:
- An admin can change a leave balance — the original approval is gone
- A payroll re-run can overwrite the original calculation — no record of what it was
- An "audit log" can be cleared by anyone with database access
- When an EPFO inspector arrives and asks what contributed to a specific PF deduction six months ago, your HRMS gives them a report from today's data — not a proof of what existed then

**This isn't a feature gap. It's an architectural flaw.**

---

## The Innovation: Immutable Ledger as Compliance Infrastructure

Dayflow treats every HR event the way banks treat money — as an **append-only ledger entry**, enforced at the database layer with SQL rules that physically block UPDATE and DELETE.

```
When leave is approved    → a debit entry is written. Forever.
When payroll runs         → a credit entry is written. Forever.
When a policy changes     → the old version is closed with a date. A new one opens.
When a salary changes     → the old fact is closed with a date. The new one is dated.
Nothing is deleted. Nothing is edited. Ever.
```

This is not a logging system bolted on top. The ledger *is* the source of truth. Every balance is computed by folding over entries — the same way your bank balance is computed from transactions — so any balance at any point in time can be reconstructed from first principles.

---

## The USP: Compliance Snapshot

**Compliance Snapshot** is Dayflow's flagship feature, and it exists because of the ledger — nothing else in the market can offer it.

One click generates a **tamper-proof audit package** for any period:

```
┌─────────────────────────────────────────────────────┐
│              COMPLIANCE SNAPSHOT                    │
│              April 2025 · Acme Corp                 │
├─────────────────────────────────────────────────────┤
│  ✓ Ledger entries for every employee                │
│    (append-only, DB-enforced, cannot be altered)    │
│                                                     │
│  ✓ Salary facts active during the period            │
│    (effective-dated, original record preserved)     │
│                                                     │
│  ✓ Leave policy version used for each approval      │
│    (versioned — changing a policy doesn't           │
│     retroactively change past approvals)            │
│                                                     │
│  ✓ Frozen payslips with full breakdown              │
│    (locked at processing time, never overwritten)   │
│                                                     │
│  ✓ Attendance records with check-in/out timestamps  │
│    (source-tagged: self / regularised / imported)   │
│                                                     │
│  Generated: 2025-08-22T09:14:32+05:30              │
│  Ledger hash: sha256:a3f9c...                       │
└─────────────────────────────────────────────────────┘
```

**What this means in practice:**

- An EPFO inspector questions a PF deduction from six months ago → export Compliance Snapshot → hand it over. Every number traces to the exact salary fact and attendance record that produced it.
- A labour court demands proof that an employee's gratuity was calculated on the correct wage definition → the ledger entry shows the salary fact version, its effective date, and the calculation inputs. Immutably.
- A tax audit asks why TDS was deducted at a certain rate in Q3 → the frozen payslip from that run, with the exact salary components that determined the rate, is one download away.
- Your CA asks to reconcile payroll → they get a structured JSON export, not a PDF that could have been regenerated today.

**No other Indian HRMS can do this because no other Indian HRMS has an immutable ledger underneath.**

---

## USP 2: Pre-Lock Payroll Intelligence

**The problem:** Over 40% of Indian companies experience payroll errors every month. They are caught after salaries are paid — meaning you have to reverse transfers, chase employees for refunds, or silently absorb the loss into next month. By then the CA has signed off and the error is compounded.

Every HRMS on the market has some form of variance report — but they all answer the wrong question. They tell you *that* a salary changed. They cannot tell you *why* — because the system that computes payroll doesn't retain the source events that caused the change. Salary was updated in a row. Attendance was edited. Leave was re-approved. The trail is gone.

**Dayflow's Pre-Lock Intelligence Report** runs automatically before every payroll lock and explains every variance from last month traced to its exact source event in the ledger:

```
Pre-Lock Variance Report — July 2025
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Ravi Sharma        +₹12,400  ↑  Salary revision effective Jul 1
                                   → fact_id:f7a2, Basic: ₹45K→₹52K
                                   → approved by: Meera (HR)

  Priya Nair         −₹6,200   ↓  2 LOP days
                                   → Jun 18 (absent), Jun 24 (absent)
                                   → attendance source: self-marked

  Kiran Desai        −₹3,100   ↓  1 LOP day + 0.5 half-day
                                   → ledger entries: #8821, #8834

  Arjun Patel         ₹0        ·  No change — verify? Last month
                                   had ₹4,200 performance bonus.

  NEW  Sneha Kulkarni  ₹38,500  ✦  New joiner Jul 15, prorated 11/22 days
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Total variance from last month: +₹41,600  (4.2%)
  Unexplained variances: 0
  ⚠  1 item requires your review before locking.
```

Every line is traceable. Every number links to a ledger entry, a salary fact, or an attendance record. Unexplained variances — where Dayflow cannot find a source event — are flagged before you lock, not after the bank transfer.

**This is structurally impossible in any mutable HRMS** because it requires:
- Frozen historical payslips to compare against (mutable HRMS: overwritten)
- Source-traced salary facts with effective dates (mutable HRMS: rows updated)
- Immutable attendance records (mutable HRMS: editable by admins)
- An append-only ledger connecting all three (mutable HRMS: doesn't exist)

**Bonus: 2-Day F&F Compliance**

Under Section 17(2) of the Code on Wages (effective November 2025), full and final settlement must be completed within **2 working days** of exit. Penalty: ₹50,000 for first offence. Companies without standardised policies face 40–60% more F&F disputes.

When an employee exits, Dayflow's F&F calculator reads directly from the ledger:
- Leave encashment = fold ledger entries as of last working day → no guessing the balance
- Salary for proration = the active salary fact on that exact date → no ambiguity
- LOP deductions = attendance absences in the final month → already calculated
- Output: a one-page settlement statement ready in under 60 seconds, with every figure sourced

No spreadsheet. No manual reconstruction. No missed 2-day deadline.

---

## What This Costs Without Dayflow

| Scenario | Typical Outcome | Cost |
|---|---|---|
| EPFO audit, missing PF trail | Arrears + 12% interest + up to 100% damages | ₹3–15L |
| Labour court, no wage history proof | Compensation order + legal fees | ₹2–8L |
| IT audit, TDS computation unclear | Interest 1%/month + scrutiny assessment | ₹1–5L |
| Wage Code violation (wrong basic structure) | Fine per employee per month | ₹50K–2L |
| Payroll reversal after error caught post-transfer | Ops cost + employee trust damage | ₹20–80K/incident |
| F&F delayed beyond 2 working days | ₹50K first offence + dispute costs | ₹50K–3L |
| **Total annual exposure (30–50 employees)** | | **₹8–25L/year** |

**Dayflow's annual fee for a 50-person company: a fraction of the first penalty.**

---

## How We're Different

| Capability | Dayflow | Zoho People | Darwinbox | GreytHR | Keka |
|---|---|---|---|---|---|
| Append-only ledger (DB-enforced) | ✅ Core | ❌ | ❌ | ❌ | ❌ |
| Compliance Snapshot (tamper-proof export) | ✅ **USP 1** | ❌ | ❌ | ❌ | ❌ |
| Pre-Lock Variance Intelligence (source-traced) | ✅ **USP 2** | ⚠️ Numbers only | ⚠️ Numbers only | ⚠️ Numbers only | ⚠️ Numbers only |
| 2-Day F&F Settlement from ledger | ✅ | ❌ Manual | ❌ Manual | ⚠️ Partial | ❌ Manual |
| Time-travel balance queries | ✅ Native | ❌ | ❌ | ❌ | ❌ |
| Effective-dated salary/policy history | ✅ | ⚠️ Partial | ⚠️ Partial | ⚠️ Partial | ⚠️ Partial |
| Payroll frozen & traceable to inputs | ✅ | ⚠️ | ⚠️ | ⚠️ | ⚠️ |
| Offline attendance (no connectivity needed) | ✅ | ❌ | ❌ | ❌ | ❌ |
| Pure policy evaluator (open, testable) | ✅ | ❌ Black-box | ❌ | ❌ | ❌ |
| Multi-tenant RLS at DB level | ✅ | ✅ | ✅ | ✅ | ✅ |
| REST API + webhooks (all tiers) | ✅ | ✅ Paid | ✅ Enterprise | ✅ Paid | ✅ Paid |

---

## The Full Feature Set

- **People** — Employee profiles, effective-dated salary, designation and department history. Every change is a new dated fact — the original is always preserved.
- **Leave** — Per-type configurable policies (accrual, carry-forward, sandwich rule, LOP conversion), real-time balance, approval workflow, ledger integration on approval.
- **Attendance** — Offline-capable check-in/out via localStorage queue, regularisation with actor trail, monthly heatmap.
- **Payroll** — Draft → Lock → Process → Frozen payslips. LOP auto-calculated from attendance absences. Full earnings/deductions breakdown per payslip.
- **Pre-Lock Variance Intelligence** — Source-traced variance report before every lock. Zero unexplained differences before money moves.
- **2-Day F&F Calculator** — Ledger-sourced settlement: leave balance, prorated salary, LOP deductions. One-page output in under 60 seconds.
- **Policy Engine** — Pure evaluator function: no black-box logic, fully testable with golden fixtures. Policy changes version-controlled, not overwritten.
- **Compliance Snapshot** — Tamper-proof audit package for any period. EPFO-ready, CA-ready, court-ready.
- **API + Webhooks** — REST endpoints with API key auth + outbox-backed webhook delivery. All tiers.
- **CSV Export** — Any resource, any date range, one request.

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│               Next.js 15 App                    │
│   Server Actions │ REST API │ Streaming UI      │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│           Append-Only Ledger Core               │
│  ledger_entries → balance_projections           │
│                                                 │
│  SQL RULE: ON UPDATE DO INSTEAD NOTHING         │
│  SQL RULE: ON DELETE DO INSTEAD NOTHING         │
│  Enforced at the database — not the app         │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│        Effective-Dated Fact Store               │
│  employment_facts  (salary · role · dept)       │
│  leave_policies    (versioned, never overwritten)│
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│         Supabase + Row Level Security           │
│  tenant_guard policy on every table             │
│  JWT claims: tenant_id + role + perm_version    │
│  permissions_version for instant revocation     │
└─────────────────────────────────────────────────┘
```

**Stack:** Next.js 15 · TypeScript · Drizzle ORM · Supabase (Postgres + Auth) · Tailwind CSS · Vercel

---

## Market Opportunity

India's HRMS market for 50–500 employee companies is growing at **14% CAGR**. It is the most underserved segment:

- Too small for Darwinbox's enterprise pricing
- Too complex and compliance-heavy for simple tools like Zoho People Essentials
- Running payroll in Excel because they don't trust the numbers their HRMS produces
- Facing 10–50× higher penalties under the 2025 Labour Codes with no structural way to prove compliance

**64% of Indian SMEs still use spreadsheets or basic punch machines for attendance.** Every one of them is one EPFO audit away from a penalty they could have avoided.

Dayflow's pitch to this segment is not "better software." It is **"statutory risk reduction."** That is a budget conversation with the CFO, not the HR head — and CFOs approve it.

---

## The One-Line Ask

> We turn your HRMS from a liability into a legal defence.

If you've ever faced an EPFO audit, a labour court notice, or a CA asking you to explain a payroll number from six months ago — Dayflow is the only HRMS that can answer those questions with structural proof, not just a report.

---

*Built at CodeKrafters · 2026*
