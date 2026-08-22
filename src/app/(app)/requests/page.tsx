import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { leaveRequests, employees } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import Link from 'next/link';

const STATUS_MAP: Record<string, 'approved' | 'pending' | 'rejected' | 'draft'> = {
  approved: 'approved',
  pending:  'pending',
  rejected: 'rejected',
  draft:    'draft',
  cancelled: 'rejected',
  withdrawn: 'rejected',
};

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual':  'Casual',
  'leave:sick':    'Sick',
  'leave:earned':  'Earned',
  'leave:compoff': 'Comp-off',
  'leave:maternity': 'Maternity',
  'leave:paternity': 'Paternity',
};

export default async function RequestsPage() {
  const claims = await getJwtClaims();

  const [emp] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.user_id, claims.sub), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  const requests = emp
    ? await db
        .select()
        .from(leaveRequests)
        .where(and(eq(leaveRequests.employee_id, emp.id), eq(leaveRequests.tenant_id, claims.tenant_id)))
        .orderBy(desc(leaveRequests.created_at))
    : [];

  return (
    <>
      <MobileHeader title="Requests" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-medium text-ink">Time Off Requests</h1>
          <Link
            href="/requests/new"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-signal text-white text-xs font-medium rounded hover:opacity-90 transition-opacity"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M6 2.5v7M2.5 6h7" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            New request
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2 mb-4">No leave requests found.</p>
            <Link
              href="/requests/new"
              className="inline-flex items-center gap-1 text-xs text-signal hover:underline font-medium"
            >
              Submit your first request &rarr;
            </Link>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {requests.map((req) => (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-paper-0 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-ink">
                    {ACCOUNT_LABELS[req.account] ?? req.account} leave
                  </p>
                  <p className="text-xs text-ink-2 mt-0.5 mono">
                    {req.from_date} &rarr; {req.to_date} ({req.days} {req.days === 1 ? 'day' : 'days'})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status={STATUS_MAP[req.status] ?? 'draft'} />
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2" aria-hidden>
                    <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
