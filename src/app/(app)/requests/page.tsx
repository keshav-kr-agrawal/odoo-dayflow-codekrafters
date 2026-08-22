import { createSupabaseServerClient } from '@/lib/supabase/server';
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
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id;

  const [emp] = tenantId && user
    ? await db.select().from(employees).where(and(eq(employees.user_id, user.id), eq(employees.tenant_id, tenantId))).limit(1)
    : [];

  const requests = emp
    ? await db.select().from(leaveRequests)
        .where(and(eq(leaveRequests.employee_id, emp.id), eq(leaveRequests.tenant_id, tenantId!)))
        .orderBy(desc(leaveRequests.created_at))
        .limit(50)
    : [];

  return (
    <>
      <MobileHeader title="Requests" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-medium text-ink">Requests</h1>
          <Link
            href="/requests/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-signal text-white text-sm font-medium rounded hover:opacity-90 transition-opacity"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path d="M7 2v10M2 7h10" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            New request
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No requests yet. Take some time off.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {requests.map((req) => (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-paper-0 transition-colors duration-120 group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-ink">
                      {ACCOUNT_LABELS[req.account] ?? req.account}
                    </p>
                    <Badge status={STATUS_MAP[req.status] ?? 'draft'}>{req.status}</Badge>
                  </div>
                  <p className="text-xs text-ink-2 mt-0.5 mono">
                    {req.from_date} → {req.to_date} · {req.days} day{req.days !== 1 ? 's' : ''}
                  </p>
                  {req.reason && <p className="text-xs text-ink-2 mt-0.5 truncate">{req.reason}</p>}
                </div>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2 group-hover:text-ink transition-colors flex-shrink-0" aria-hidden>
                  <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
