'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { payrollRuns, payslips, employees, employmentFacts, ledgerEntries, attendanceDays } from '@/db/schema';
import { and, eq, isNull, gte, lte, sum } from 'drizzle-orm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { computePayroll, workingDaysInMonth } from '@/lib/payroll';
import { appendEntry } from '@/lib/ledger';

async function assertAdminTenant(expectedTenantId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');
  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') throw new Error('Unauthorized');
  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (tenantId !== expectedTenantId) throw new Error('Unauthorized');
  return user;
}

export async function initiatePayrollRun(input: { tenantId: string; year: number; month: number }) {
  await assertAdminTenant(input.tenantId);
  await db.insert(payrollRuns).values({
    tenant_id: input.tenantId,
    period_year: input.year,
    period_month: input.month,
    status: 'draft',
  });
  revalidatePath('/payroll');
}

export async function lockPayrollRun(runId: string, tenantId: string) {
  await assertAdminTenant(tenantId);
  await db.update(payrollRuns)
    .set({ status: 'locked', locked_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .where(and(eq(payrollRuns.id, runId), eq(payrollRuns.tenant_id, tenantId)));
  revalidatePath('/payroll');
}

export async function processPayrollRun(runId: string, tenantId: string) {
  const user = await assertAdminTenant(tenantId);

  const [run] = await db.select().from(payrollRuns)
    .where(and(eq(payrollRuns.id, runId), eq(payrollRuns.tenant_id, tenantId))).limit(1);
  if (!run || run.status !== 'locked') throw new Error('Run must be locked first');

  const year = run.period_year!;
  const month = run.period_month!;
  const periodStart = `${year}-${String(month).padStart(2, '0')}-01`;
  const daysInMonth = new Date(year, month, 0).getDate();
  const periodEnd = `${year}-${String(month).padStart(2, '0')}-${daysInMonth}`;
  const totalWorkingDays = workingDaysInMonth(year, month);

  await db.update(payrollRuns).set({ status: 'processing', updated_at: new Date().toISOString() })
    .where(eq(payrollRuns.id, runId));

  try {
    const empList = await db.select().from(employees).where(and(eq(employees.tenant_id, tenantId), eq(employees.status, 'active')));

    let totalGross = 0, totalNet = 0, totalLop = 0;

    for (const emp of empList) {
      // Get current salary fact
      const [salaryFact] = await db.select().from(employmentFacts)
        .where(and(
          eq(employmentFacts.employee_id, emp.id),
          eq(employmentFacts.tenant_id, tenantId),
          eq(employmentFacts.fact_type, 'salary'),
          isNull(employmentFacts.valid_to),
        )).limit(1);

      if (!salaryFact) continue;

      const salaryValue = salaryFact.value as Record<string, string>;
      const monthlySalary = Number(salaryValue['amount'] ?? 0);
      if (monthlySalary <= 0) continue;

      // Get LOP days from ledger (negative leave entries that were LOP)
      const lopEntries = await db.select().from(ledgerEntries)
        .where(and(
          eq(ledgerEntries.tenant_id, tenantId),
          eq(ledgerEntries.subject_id, emp.id),
          eq(ledgerEntries.event_type, 'leave.approved'),
          gte(ledgerEntries.effective_on, periodStart),
          lte(ledgerEntries.effective_on, periodEnd),
        ));

      // Count attendance
      const attRecords = await db.select().from(attendanceDays)
        .where(and(
          eq(attendanceDays.employee_id, emp.id),
          eq(attendanceDays.tenant_id, tenantId),
          gte(attendanceDays.work_date, periodStart),
          lte(attendanceDays.work_date, periodEnd),
          eq(attendanceDays.status, 'absent'),
        ));

      const lopDays = attRecords.length; // simple: absent days become LOP
      const paidDays = Math.max(0, totalWorkingDays - lopDays);

      const result = computePayroll({
        salary: { basic: monthlySalary * 0.5, hra: monthlySalary * 0.2, special_allowance: monthlySalary * 0.3 },
        workingDays: totalWorkingDays,
        paidDays,
        lopDays,
      });

      await db.insert(payslips).values({
        tenant_id: tenantId,
        run_id: runId,
        employee_id: emp.id,
        period_year: year,
        period_month: month,
        gross: String(result.gross),
        deductions: String(result.deductions),
        net: String(result.net),
        lop_days: lopDays,
        working_days: totalWorkingDays,
        paid_days: paidDays,
        breakdown: result.breakdown,
        frozen_at: new Date().toISOString(),
      });

      totalGross += result.gross;
      totalNet += result.net;
      totalLop += lopDays;
    }

    await db.update(payrollRuns).set({
      status: 'done',
      processed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      summary: {
        headcount: empList.length,
        total_gross: Math.round(totalGross * 100) / 100,
        total_net: Math.round(totalNet * 100) / 100,
        lop_days: totalLop,
      },
    }).where(eq(payrollRuns.id, runId));
  } catch (err) {
    await db.update(payrollRuns).set({
      status: 'failed',
      error: String(err),
      updated_at: new Date().toISOString(),
    }).where(eq(payrollRuns.id, runId));
    throw err;
  }

  revalidatePath('/payroll');
}
