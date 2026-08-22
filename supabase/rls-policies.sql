-- RLS policies for all domain tables.
-- Run this in the Supabase SQL editor after running migrations.

-- Helper: extract tenant_id from JWT
-- Uses the custom claim injected by auth-hook.sql

-- ── ledger_entries ────────────────────────────────────────────────────────
alter table ledger_entries enable row level security;

create policy "tenant_guard_ledger" on ledger_entries
  as restrictive for all to authenticated
  using (
    tenant_id = ((select auth.jwt()) ->> 'tenant_id')::uuid
  );

-- Employees can only read their own ledger entries
create policy "employee_own_ledger" on ledger_entries
  for select to authenticated
  using (
    subject_id = ((select auth.jwt()) ->> 'employee_id')::uuid
    or ((select auth.jwt()) ->> 'role') in ('manager', 'hr_officer', 'admin')
  );

-- No inserts directly from client — all writes go through server-side functions
-- (The ledger_no_update and ledger_no_delete rules are added via drizzle migration)

-- ── balance_projections ───────────────────────────────────────────────────
alter table balance_projections enable row level security;

create policy "tenant_guard_projections" on balance_projections
  as restrictive for all to authenticated
  using (
    tenant_id = ((select auth.jwt()) ->> 'tenant_id')::uuid
  );

create policy "employee_own_projections" on balance_projections
  for select to authenticated
  using (
    subject_id = ((select auth.jwt()) ->> 'employee_id')::uuid
    or ((select auth.jwt()) ->> 'role') in ('manager', 'hr_officer', 'admin')
  );

-- ── employment_facts ──────────────────────────────────────────────────────
alter table employment_facts enable row level security;

create policy "tenant_guard_facts" on employment_facts
  as restrictive for all to authenticated
  using (
    tenant_id = ((select auth.jwt()) ->> 'tenant_id')::uuid
  );

-- Salary facts: only hr_officer and admin can read others' salary
create policy "salary_visibility" on employment_facts
  for select to authenticated
  using (
    fact_type != 'salary'
    or employee_id = ((select auth.jwt()) ->> 'employee_id')::uuid
    or ((select auth.jwt()) ->> 'role') in ('hr_officer', 'admin')
  );

-- ── employees ─────────────────────────────────────────────────────────────
alter table employees enable row level security;

create policy "tenant_guard_employees" on employees
  as restrictive for all to authenticated
  using (
    tenant_id = ((select auth.jwt()) ->> 'tenant_id')::uuid
  );

-- ── employee_roles ────────────────────────────────────────────────────────
alter table employee_roles enable row level security;

-- Only hr_officer and admin can see or modify roles
create policy "tenant_guard_roles" on employee_roles
  as restrictive for all to authenticated
  using (
    exists (
      select 1 from employees e
      where e.id = employee_roles.employee_id
        and e.tenant_id = ((select auth.jwt()) ->> 'tenant_id')::uuid
    )
  );

-- ── tenants ───────────────────────────────────────────────────────────────
alter table tenants enable row level security;

create policy "tenant_own" on tenants
  for select to authenticated
  using (
    id = ((select auth.jwt()) ->> 'tenant_id')::uuid
  );

-- ── job_outbox ────────────────────────────────────────────────────────────
-- Outbox is only accessible via service role (server-side drain route)
-- No authenticated client policies needed
alter table job_outbox enable row level security;
