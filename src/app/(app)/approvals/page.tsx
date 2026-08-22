import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { leaveRequests, employees } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import Link from 'next/link';

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual': 'Casual', 'leave:sick': 'Sick', 'leave:earned': 'Earned',
  'leave:compoff': 'Comp-off', 'leave:maternity': 'Maternity', 'leave:paternity': 'Paternity',
};

export default async function ApprovalsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const pending = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.tenant_id, tenantId), eq(leaveRequests.status, 'pending')))
    .orderBy(desc(leaveRequests.created_at));

  // Load employee names
  const empIds = [...new Set(pending.map(r => r.employee_id))];
  const empRecords = empIds.length
    ? await db.select().from(employees).where(eq(employees.tenant_id, tenantId))
    : [];
  const empMap = new Map(empRecords.map(e => [e.id, e.full_name]));

  return (
    <>
      <MobileHeader title="Approvals" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-medium text-ink">Approvals</h1>
          {pending.length > 0 && (
            <span className="text-xs font-medium bg-[#FEF3E2] text-pending border border-[#E8C98A] px-2 py-1 rounded">
              {pending.length} pending
            </span>
          )}
        </div>

        {pending.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No pending approvals. All clear.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {pending.map((req) => {
              const submittedDaysAgo = Math.floor((Date.now() - new Date(req.created_at).getTime()) / 86400000);
              return (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="flex items-start gap-4 px-5 py-4 hover:bg-paper-0 transition-colors duration-120 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-ink">{empMap.get(req.employee_id) ?? 'Unknown'}</p>
                      <span className="text-xs text-ink-2">{ACCOUNT_LABELS[req.account] ?? req.account}</span>
                      <Badge status="pending" />
                      {submittedDaysAgo >= 2 && (
                        <span className="text-xs text-pending">{submittedDaysAgo}d waiting</span>
                      )}
                    </div>
                    <p className="text-xs text-ink-2 mt-0.5 mono">
                      {req.from_date} → {req.to_date} · {req.days} day{req.days !== 1 ? 's' : ''}
                    </p>
                    {req.reason && <p className="text-xs text-ink-2 mt-0.5 truncate">{req.reason}</p>}
                  </div>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2 group-hover:text-ink transition-colors flex-shrink-0 mt-1" aria-hidden>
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
