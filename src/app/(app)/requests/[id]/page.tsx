import { notFound } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { leaveRequests, employees } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import { RequestActions } from './request-actions';

const STATUS_BADGE: Record<string, 'approved' | 'pending' | 'rejected' | 'draft'> = {
  approved: 'approved', pending: 'pending', rejected: 'rejected',
  draft: 'draft', cancelled: 'rejected', withdrawn: 'rejected',
};

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual': 'Casual Leave', 'leave:sick': 'Sick Leave', 'leave:earned': 'Earned Leave',
  'leave:compoff': 'Comp-off', 'leave:maternity': 'Maternity Leave', 'leave:paternity': 'Paternity Leave',
};

interface Props { params: Promise<{ id: string }> }

export default async function RequestDetailPage({ params }: Props) {
  const { id } = await params;
  const claims = await getJwtClaims();

  const [req] = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.id, id), eq(leaveRequests.tenant_id, claims.tenant_id))).limit(1);
  if (!req) notFound();

  const [emp] = await db.select().from(employees).where(eq(employees.id, req.employee_id)).limit(1);

  return (
    <>
      <MobileHeader title="Request Detail" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-paper-1 border border-rule rounded p-6">
          <div className="flex items-center justify-between border-b border-rule pb-4 mb-4">
            <div>
              <h1 className="text-xl font-medium text-ink">
                {ACCOUNT_LABELS[req.account] ?? req.account}
              </h1>
              <p className="text-xs text-ink-2 mt-0.5">{emp?.full_name ?? 'Employee'} · {emp?.employee_code}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge status={STATUS_BADGE[req.status] ?? 'draft'} />
              <RequestActions requestId={req.id} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <div>
              <span className="text-xs text-ink-2 block">From</span>
              <span className="text-ink mono">{req.from_date}</span>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">To</span>
              <span className="text-ink mono">{req.to_date}</span>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Total days</span>
              <span className="text-ink">{req.days} days</span>
            </div>
            <div>
              <span className="text-xs text-ink-2 block">Half day</span>
              <span className="text-ink">{req.half_day ? `Yes (${req.half_day})` : 'No'}</span>
            </div>
          </div>

          {req.reason && (
            <div className="border-t border-rule pt-4">
              <span className="text-xs text-ink-2 block mb-1">Reason</span>
              <p className="text-sm text-ink bg-paper-0 p-3 rounded border border-rule">{req.reason}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
