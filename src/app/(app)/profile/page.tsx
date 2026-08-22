import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { employees, employmentFacts, balanceProjections } from '@/db/schema';
import { and, eq, isNull, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual':  'Casual Leave',
  'leave:sick':    'Sick Leave',
  'leave:earned':  'Earned Leave',
  'leave:compoff': 'Comp-off',
};

export default async function ProfilePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const [emp] = user
    ? await db.select().from(employees).where(and(eq(employees.user_id, user.id), eq(employees.tenant_id, tenantId))).limit(1)
    : [];

  const facts = emp
    ? await db.select().from(employmentFacts)
        .where(and(eq(employmentFacts.employee_id, emp.id), isNull(employmentFacts.valid_to)))
    : [];

  const today = new Date().toISOString().slice(0, 10);

  const balances = emp
    ? await db.select().from(balanceProjections)
        .where(and(eq(balanceProjections.subject_id, emp.id), eq(balanceProjections.as_of, today)))
    : [];

  const factsMap = new Map(facts.map(f => [f.fact_type, f.value as Record<string, string>]));
  const balanceMap = new Map(balances.map(b => [b.account, b.balance]));

  return (
    <>
      <MobileHeader title="Profile" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {emp ? (
          <>
            {/* Avatar + header */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-16 h-16 rounded-full bg-signal flex items-center justify-center flex-shrink-0">
                <span className="text-white text-2xl font-medium">
                  {emp.full_name[0]?.toUpperCase() ?? '?'}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-medium text-ink">{emp.full_name}</h1>
                  <Badge status={emp.status === 'active' ? 'active' : 'inactive'}>{emp.status}</Badge>
                </div>
                <p className="text-sm text-ink-2">{emp.email}</p>
                <p className="text-xs text-ink-2 mt-0.5 mono">{emp.employee_code}</p>
              </div>
            </div>

            {/* Employment details */}
            <section className="mb-6">
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Employment</h2>
              <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
                {[
                  { label: 'Designation', value: factsMap.get('designation')?.['title'] },
                  { label: 'Department',  value: factsMap.get('department')?.['name'] },
                  { label: 'Manager',     value: factsMap.get('manager')?.['name'] },
                  { label: 'Salary',      value: factsMap.get('salary')?.['amount'] ? `₹${Number(factsMap.get('salary')!['amount']).toLocaleString('en-IN')} / month` : undefined },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between px-5 py-3">
                    <span className="text-xs text-ink-2">{label}</span>
                    <span className="text-sm text-ink">{value ?? <span className="text-ink-2 italic text-xs">Not set</span>}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Leave balances */}
            <section>
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Leave balances</h2>
              {balances.length === 0 ? (
                <div className="bg-paper-1 border border-rule rounded p-6 text-center">
                  <p className="text-sm text-ink-2">No balance records yet. Connect your Supabase project to see live balances.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {[...balanceMap.entries()].map(([account, balance]) => (
                    <div key={account} className="bg-paper-1 border border-rule rounded p-4">
                      <p className="text-xs text-ink-2">{ACCOUNT_LABELS[account] ?? account}</p>
                      <p className="text-2xl font-medium text-ink mono mt-1">{parseFloat(balance).toFixed(1)}</p>
                      <p className="text-xs text-ink-2">days</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">Employee record not found. Contact your HR admin.</p>
          </div>
        )}
      </div>
    </>
  );
}
