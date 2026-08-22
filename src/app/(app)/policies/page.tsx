import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { leavePolicies } from '@/db/schema';
import { eq, isNull, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import Link from 'next/link';

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual':  'Casual Leave',
  'leave:sick':    'Sick Leave',
  'leave:earned':  'Earned Leave',
  'leave:compoff': 'Comp-off',
  'leave:maternity': 'Maternity Leave',
  'leave:paternity': 'Paternity Leave',
};

export default async function PoliciesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';

  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id;

  const policies = tenantId
    ? await db.select().from(leavePolicies)
        .where(eq(leavePolicies.tenant_id, tenantId))
        .orderBy(desc(leavePolicies.version))
    : [];

  // Group by account, latest version first
  const byAccount = new Map<string, typeof policies[number][]>();
  for (const p of policies) {
    if (!byAccount.has(p.account)) byAccount.set(p.account, []);
    byAccount.get(p.account)!.push(p);
  }

  return (
    <>
      <MobileHeader title="Leave Policies" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-medium text-ink">Leave Policies</h1>
            <p className="text-sm text-ink-2 mt-1">Versioned — editing creates a new version, history is preserved.</p>
          </div>
          <Link
            href="/policies/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-signal text-white text-sm font-medium rounded hover:opacity-90 transition-opacity"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path d="M7 2v10M2 7h10" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            New policy
          </Link>
        </div>

        {byAccount.size === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No policies yet. Create one to start managing leave.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {[...byAccount.entries()].map(([account, versions]) => {
              const current = versions.find(p => !p.effective_to) ?? versions[0]!;
              return (
                <div key={account} className="bg-paper-1 border border-rule rounded">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-rule">
                    <div>
                      <p className="text-sm font-medium text-ink">{current.name}</p>
                      <p className="text-xs text-ink-2">{ACCOUNT_LABELS[account] ?? account} · v{current.version}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge status={current.effective_to ? 'inactive' : 'active'}>
                        {current.effective_to ? 'superseded' : 'active'}
                      </Badge>
                      <Link
                        href={`/policies/${current.id}`}
                        className="text-xs text-signal hover:underline"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                  <div className="px-5 py-3">
                    <PolicyRulesSummary rules={current.rules as Record<string, unknown>} />
                  </div>
                  {versions.length > 1 && (
                    <div className="px-5 py-2 border-t border-rule">
                      <p className="text-xs text-ink-2">{versions.length - 1} previous version(s)</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function PolicyRulesSummary({ rules }: { rules: Record<string, unknown> }) {
  const accrual = rules['accrual'] as { days_per_year?: number; method?: string } | undefined;
  const carry = rules['carry_forward'] as { allowed?: boolean; max_days?: number } | undefined;
  const neg = rules['negative_balance'] as { allowed?: boolean } | undefined;

  return (
    <div className="flex flex-wrap gap-4 text-xs text-ink-2">
      {accrual?.days_per_year !== undefined && (
        <span>{accrual.days_per_year} days/year ({accrual.method})</span>
      )}
      {carry !== undefined && (
        <span>Carry-forward: {carry.allowed ? (carry.max_days ? `max ${carry.max_days} days` : 'unlimited') : 'none'}</span>
      )}
      {neg !== undefined && (
        <span>Negative balance: {neg.allowed ? 'allowed' : 'not allowed'}</span>
      )}
    </div>
  );
}
