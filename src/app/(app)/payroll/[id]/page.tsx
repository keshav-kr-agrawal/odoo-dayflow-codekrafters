import { notFound, redirect } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { payrollRuns, payslips, employees } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import { RunActions } from './run-actions';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const STATUS_BADGE: Record<string, 'approved' | 'pending' | 'rejected' | 'draft'> = {
  done: 'approved', locked: 'pending', processing: 'pending', draft: 'draft', failed: 'rejected',
};

interface Props { params: Promise<{ id: string }> }

export default async function PayrollRunPage({ params }: Props) {
  const { id } = await params;
  const claims = await getJwtClaims();
  if (claims.role !== 'hr_officer' && claims.role !== 'admin') redirect('/dashboard');

  const [run] = await db.select().from(payrollRuns)
    .where(and(eq(payrollRuns.id, id), eq(payrollRuns.tenant_id, claims.tenant_id))).limit(1);
  if (!run) notFound();

  const slips = await db.select().from(payslips).where(and(eq(payslips.run_id, id), eq(payslips.tenant_id, claims.tenant_id)));

  const empRecords = slips.length
    ? await db.select().from(employees).where(eq(employees.tenant_id, claims.tenant_id))
    : [];
  const empMap = new Map(empRecords.map(e => [e.id, e.full_name]));

  const summary = (run.summary || {}) as Record<string, number>;

  return (
    <>
      <MobileHeader title={`Payroll ${MONTHS[run.period_month - 1]} ${run.period_year}`} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-medium text-ink">
              {MONTHS[run.period_month - 1]} {run.period_year} Payroll
            </h1>
            <p className="text-xs text-ink-2 mt-1">
              {summary['headcount'] ?? slips.length} employees · Gross ₹{Number(summary['total_gross'] ?? 0).toLocaleString('en-IN')} · Net ₹{Number(summary['total_net'] ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge status={STATUS_BADGE[run.status] ?? 'draft'} />
            <RunActions run={run} />
          </div>
        </div>

        <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
          {slips.length === 0 ? (
            <p className="p-5 text-sm text-ink-2 text-center">No payslips calculated yet.</p>
          ) : (
            slips.map(s => (
              <div key={s.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm text-ink font-medium">{empMap.get(s.employee_id) ?? 'Employee'}</p>
                  <p className="text-xs text-ink-2 mono font-mono">Gross ₹{Number(s.gross).toLocaleString('en-IN')} · Deductions ₹{Number(s.deductions).toLocaleString('en-IN')}</p>
                </div>
                <span className="text-sm font-medium text-ink mono">₹{Number(s.net).toLocaleString('en-IN')}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
