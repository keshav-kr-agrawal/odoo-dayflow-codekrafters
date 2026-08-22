import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { payrollRuns } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import Link from 'next/link';
import { InitiateRunButton } from './initiate-run-button';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const STATUS_BADGE: Record<string, 'approved' | 'pending' | 'rejected' | 'draft'> = {
  done: 'approved', locked: 'pending', processing: 'pending', draft: 'draft', failed: 'rejected',
};

export default async function PayrollPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const runs = await db.select().from(payrollRuns)
    .where(eq(payrollRuns.tenant_id, tenantId))
    .orderBy(desc(payrollRuns.period_year), desc(payrollRuns.period_month));

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const hasCurrentRun = runs.some(r => r.period_year === currentYear && r.period_month === currentMonth);

  return (
    <>
      <MobileHeader title="Payroll" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-medium text-ink">Payroll</h1>
            <p className="text-sm text-ink-2 mt-1">Draft → Locked → Processing → Done</p>
          </div>
          {!hasCurrentRun && (
            <InitiateRunButton tenantId={tenantId} year={currentYear} month={currentMonth} />
          )}
        </div>

        {runs.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No payroll runs yet. Initiate the first run for this month.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {runs.map((run) => {
              const summary = run.summary as Record<string, unknown> | null;
              return (
                <Link
                  key={run.id}
                  href={`/payroll/${run.id}`}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-paper-0 transition-colors duration-120 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-ink">
                        {MONTHS[(run.period_month ?? 1) - 1]} {run.period_year}
                      </p>
                      <Badge status={STATUS_BADGE[run.status] ?? 'draft'}>{run.status}</Badge>
                    </div>
                    {summary && (
                      <p className="text-xs text-ink-2 mt-0.5">
                        {summary['headcount'] as number ?? 0} employees ·
                        ₹{Number(summary['total_gross'] ?? 0).toLocaleString('en-IN')} gross
                      </p>
                    )}
                  </div>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2 group-hover:text-ink transition-colors flex-shrink-0" aria-hidden>
                    <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
