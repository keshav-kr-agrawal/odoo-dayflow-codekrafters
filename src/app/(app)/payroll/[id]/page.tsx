import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const [run] = await db.select().from(payrollRuns)
    .where(and(eq(payrollRuns.id, id), eq(payrollRuns.tenant_id, tenantId))).limit(1);
  if (!run) notFound();

  const slips = await db.select().from(payslips).where(and(eq(payslips.run_id, id), eq(payslips.tenant_id, tenantId)));
  const empRecords = await db.select().from(employees).where(eq(employees.tenant_id, tenantId));
  const empMap = new Map(empRecords.map(e => [e.id, e.full_name]));

  const summary = run.summary as Record<string, unknown> | null;

  return (
    <>
      <MobileHeader title="Payroll Run" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-medium text-ink">
            {MONTHS[(run.period_month ?? 1) - 1]} {run.period_year}
          </h1>
          <Badge status={STATUS_BADGE[run.status] ?? 'draft'}>{run.status}</Badge>
        </div>
        <p className="text-sm text-ink-2 mb-6">Payroll run · {slips.length} payslips</p>

        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Employees', value: String(summary['headcount'] ?? 0) },
              { label: 'Total gross', value: `₹${Number(summary['total_gross'] ?? 0).toLocaleString('en-IN')}` },
              { label: 'Total net', value: `₹${Number(summary['total_net'] ?? 0).toLocaleString('en-IN')}` },
              { label: 'LOP days', value: String(summary['lop_days'] ?? 0) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-paper-1 border border-rule rounded p-4">
                <p className="text-xs text-ink-2">{label}</p>
                <p className="text-sm font-medium text-ink mono mt-1">{value}</p>
              </div>
            ))}
          </div>
        )}

        <RunActions run={{ id: run.id, status: run.status, tenant_id: run.tenant_id }} />

        {slips.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Payslips</h2>
            <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
              {slips.map((slip) => (
                <div key={slip.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink">{empMap.get(slip.employee_id) ?? 'Unknown'}</p>
                    <p className="text-xs text-ink-2">
                      {slip.paid_days}/{slip.working_days} days · LOP: {slip.lop_days}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-ink mono">₹{Number(slip.net).toLocaleString('en-IN')}</p>
                    <p className="text-xs text-ink-2">Gross: ₹{Number(slip.gross).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {run.error && (
          <div className="mt-4 bg-[#F9EDED] border border-flag rounded p-4">
            <p className="text-sm text-flag font-medium">Processing error</p>
            <p className="text-xs text-ink-2 mt-1 mono">{run.error}</p>
          </div>
        )}
      </div>
    </>
  );
}
