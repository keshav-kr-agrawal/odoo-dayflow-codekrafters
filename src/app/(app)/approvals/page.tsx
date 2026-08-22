import { redirect } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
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
  const claims = await getJwtClaims();
  if (claims.role !== 'hr_officer' && claims.role !== 'admin') redirect('/dashboard');

  const pending = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.tenant_id, claims.tenant_id), eq(leaveRequests.status, 'pending')))
    .orderBy(desc(leaveRequests.created_at));

  // Load employee names
  const empIds = [...new Set(pending.map(r => r.employee_id))];
  const empRecords = empIds.length
    ? await db.select().from(employees).where(eq(employees.tenant_id, claims.tenant_id))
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
            <p className="text-sm text-ink-2">No pending leave requests to review.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {pending.map((req) => (
              <div key={req.id} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium text-ink">{empMap.get(req.employee_id) ?? 'Employee'}</p>
                  <p className="text-xs text-ink-2 mt-0.5">
                    {ACCOUNT_LABELS[req.account] ?? req.account} leave · {req.from_date} to {req.to_date} ({req.days} days)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status="pending" />
                  <Link href={`/requests/${req.id}`} className="text-xs text-signal hover:underline">
                    Review
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
