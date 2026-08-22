import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { employees, leavePolicies, balanceProjections } from '@/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { LeaveRequestForm } from './leave-request-form';

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function NewRequestPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const defaultAccount = params['account'] ?? '';
  const claims = await getJwtClaims();

  const [emp] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.user_id, claims.sub), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  const policies = await db
    .select()
    .from(leavePolicies)
    .where(and(eq(leavePolicies.tenant_id, claims.tenant_id), isNull(leavePolicies.effective_to)));

  const today = new Date().toISOString().slice(0, 10);

  const balances = emp
    ? await db.select().from(balanceProjections)
        .where(and(eq(balanceProjections.subject_id, emp.id), eq(balanceProjections.tenant_id, claims.tenant_id), eq(balanceProjections.as_of, today)))
    : [];

  const balanceMap = new Map(balances.map(b => [b.account, b.balance]));

  return (
    <>
      <MobileHeader title="New Request" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">New leave request</h1>
        {emp ? (
          <LeaveRequestForm
            employeeId={emp.id}
            tenantId={claims.tenant_id}
            defaultAccount={defaultAccount}
            policies={policies.map(p => ({
              id: p.id,
              account: p.account,
              name: p.name,
              rules: p.rules as Record<string, unknown>,
            }))}
            balanceMap={Object.fromEntries(balanceMap)}
          />
        ) : (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">Employee record not found. Contact your HR admin.</p>
          </div>
        )}
      </div>
    </>
  );
}
