'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { leaveRequests } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { appendEntry } from '@/lib/ledger';
import type { Verdict } from '@/lib/policy';

interface SubmitLeaveInput {
  employeeId: string;
  tenantId: string;
  account: string;
  policyId: string;
  fromDate: string;
  toDate: string;
  days: number;
  halfDay: string | null;
  reason: string;
  verdict: Verdict;
}

export async function submitLeaveRequest(input: SubmitLeaveInput) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (tenantId !== input.tenantId) throw new Error('Unauthorized');

  await db.insert(leaveRequests).values({
    tenant_id: input.tenantId,
    employee_id: input.employeeId,
    account: input.account,
    policy_id: input.policyId,
    from_date: input.fromDate,
    to_date: input.toDate,
    days: input.days,
    half_day: input.halfDay,
    reason: input.reason,
    status: 'pending',
    verdict: input.verdict,
  });

  revalidatePath('/requests');
  revalidatePath('/approvals');
}

export async function approveLeaveRequest(requestId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') throw new Error('Unauthorized');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;

  const [req] = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.id, requestId), eq(leaveRequests.tenant_id, tenantId!)))
    .limit(1);

  if (!req) throw new Error('Not found');
  if (req.status !== 'pending') throw new Error('Not pending');

  // Write ledger entry (debit)
  const entry = await appendEntry(db, {
    tenant_id: tenantId!,
    subject_id: req.employee_id,
    account: req.account,
    event_type: 'leave.approved',
    delta: String(-req.days),
    effective_on: req.from_date,
    actor_id: user.id,
    reason: `Leave approved: ${req.from_date} to ${req.to_date}`,
    ref_type: 'leave_request',
    ref_id: req.id,
    policy_id: req.policy_id ?? undefined,
    metadata: { days: req.days, half_day: req.half_day },
  });

  await db.update(leaveRequests)
    .set({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approver_id: user.id,
      ledger_entry_id: String(entry.id),
      updated_at: new Date().toISOString(),
    })
    .where(eq(leaveRequests.id, requestId));

  revalidatePath('/approvals');
  revalidatePath('/requests');
}

export async function rejectLeaveRequest(requestId: string, note: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') throw new Error('Unauthorized');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;

  await db.update(leaveRequests)
    .set({
      status: 'rejected',
      rejected_at: new Date().toISOString(),
      rejection_note: note,
      updated_at: new Date().toISOString(),
    })
    .where(and(eq(leaveRequests.id, requestId), eq(leaveRequests.tenant_id, tenantId!)));

  revalidatePath('/approvals');
  revalidatePath('/requests');
}

export async function withdrawLeaveRequest(requestId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;

  const [req] = await db.select().from(leaveRequests)
    .where(and(eq(leaveRequests.id, requestId), eq(leaveRequests.tenant_id, tenantId!)))
    .limit(1);

  if (!req) throw new Error('Not found');
  if (req.status !== 'pending' && req.status !== 'draft') throw new Error('Cannot withdraw');

  await db.update(leaveRequests)
    .set({ status: 'withdrawn', updated_at: new Date().toISOString() })
    .where(eq(leaveRequests.id, requestId));

  revalidatePath('/requests');
}
