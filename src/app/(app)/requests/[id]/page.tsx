import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  const isAdmin = role === 'hr_officer' || role === 'admin';

  const [req] = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.id, id), eq(leaveRequests.tenant_id, tenantId)))
    .limit(1);

  if (!req) notFound();

  const [emp] = await db.select().from(employees).where(eq(employees.id, req.employee_id)).limit(1);

  const verdict = req.verdict as Record<string, unknown> | null;

  return (
    <>
      <MobileHeader title="Leave Request" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-2xl font-medium text-ink">{ACCOUNT_LABELS[req.account] ?? req.account}</h1>
          <Badge status={STATUS_BADGE[req.status] ?? 'draft'}>{req.status}</Badge>
        </div>

        <div className="bg-paper-1 border border-rule rounded divide-y divide-rule mb-6">
          <Row label="Employee" value={emp?.full_name ?? req.employee_id} />
          <Row label="From" value={req.from_date} mono />
          <Row label="To" value={req.to_date} mono />
          <Row label="Days" value={`${req.days}${req.half_day ? ` (${req.half_day} half)` : ''}`} />
          {req.reason && <Row label="Reason" value={req.reason} />}
          {req.rejection_note && <Row label="Rejection note" value={req.rejection_note} />}
          <Row label="Submitted" value={req.created_at.slice(0, 16).replace('T', ' ')} mono />
        </div>

        {verdict && (
          <div className={`rounded p-4 text-sm border mb-6 ${verdict['eligible'] ? 'bg-[#E8F3EF] border-signal' : 'bg-[#F9EDED] border-flag'}`}>
            <p className={`font-medium ${verdict['eligible'] ? 'text-signal' : 'text-flag'}`}>
              Policy verdict: {verdict['eligible'] ? 'Eligible' : 'Not eligible at submission'}
            </p>
            {(verdict['warnings'] as string[] | undefined)?.map((w, i) => (
              <p key={i} className="text-xs mt-1 text-ink-2">· {w}</p>
            ))}
          </div>
        )}

        {isAdmin && req.status === 'pending' && (
          <RequestActions requestId={req.id} />
        )}

        {req.ledger_entry_id && (
          <p className="text-xs text-ink-2 mt-4">Ledger entry #{req.ledger_entry_id}</p>
        )}
      </div>
    </>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <span className="text-xs text-ink-2">{label}</span>
      <span className={`text-sm text-ink ${mono ? 'mono' : ''}`}>{value}</span>
    </div>
  );
}
