import { redirect } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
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
  const claims = await getJwtClaims();
  if (claims.role !== 'hr_officer' && claims.role !== 'admin') redirect('/dashboard');

  const runs = await db.select().from(payrollRuns)
    .where(eq(payrollRuns.tenant_id, claims.tenant_id))
    .orderBy(desc(payrollRuns.period_year), desc(payrollRuns.period_month));

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  return (
    <>
      <MobileHeader title="Payroll" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-medium text-ink">Payroll</h1>
          <InitiateRunButton
            tenantId={claims.tenant_id}
            year={currentYear}
            month={currentMonth}
          />
        </div>

        {runs.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No payroll runs yet. Click "Initiate run" to start processing for this month.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {runs.map((run) => {
              const summary = (run.summary || {}) as Record<string, number>;
              return (
                <div key={run.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {MONTHS[run.period_month - 1]} {run.period_year}
                    </p>
                    <p className="text-xs text-ink-2 mt-0.5">
                      {summary['headcount'] ?? 0} employees · Gross ₹{Number(summary['total_gross'] ?? 0).toLocaleString('en-IN')} · Net ₹{Number(summary['total_net'] ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge status={STATUS_BADGE[run.status] ?? 'draft'} />
                    <Link href={`/payroll/${run.id}`} className="text-xs text-signal hover:underline">
                      View
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
