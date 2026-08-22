import { notFound } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { employees, employmentFacts } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import { FactEditor } from './fact-editor';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EmployeeProfilePage({ params }: Props) {
  const { id } = await params;
  const claims = await getJwtClaims();
  const isAdmin = claims.role === 'hr_officer' || claims.role === 'admin';

  const [emp] = await db.select().from(employees)
    .where(and(eq(employees.id, id), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  if (!emp) notFound();

  const facts = await db.select().from(employmentFacts)
    .where(and(eq(employmentFacts.employee_id, id), eq(employmentFacts.tenant_id, claims.tenant_id)))
    .orderBy(desc(employmentFacts.valid_from));

  // Current active facts (valid_to is null)
  const activeFacts = new Map<string, typeof facts[number]>();
  for (const f of facts) {
    if (!f.valid_to && !activeFacts.has(f.fact_type)) {
      activeFacts.set(f.fact_type, f);
    }
  }

  return (
    <>
      <MobileHeader title={emp.full_name} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-signal flex items-center justify-center text-white text-xl font-medium flex-shrink-0">
            {emp.full_name[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-medium text-ink">{emp.full_name}</h1>
              <Badge status={emp.status === 'active' ? 'active' : 'inactive'} />
            </div>
            <p className="text-sm text-ink-2 mt-0.5">{emp.email} · {emp.employee_code}</p>
          </div>
        </div>

        {/* Current Active Facts */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Current Details</h2>
          </div>
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {[
              { type: 'designation', label: 'Designation', val: (activeFacts.get('designation')?.value as Record<string, string>)?.title },
              { type: 'department',  label: 'Department',  val: (activeFacts.get('department')?.value as Record<string, string>)?.name },
              { type: 'manager',     label: 'Manager',     val: (activeFacts.get('manager')?.value as Record<string, string>)?.name },
              { type: 'salary',      label: 'Salary',      val: (activeFacts.get('salary')?.value as Record<string, string>)?.amount ? `₹${Number((activeFacts.get('salary')?.value as Record<string, string>)?.amount).toLocaleString('en-IN')} / mo` : undefined },
            ].map(({ type, label, val }) => (
              <div key={type} className="flex items-center justify-between px-5 py-3">
                <span className="text-xs text-ink-2">{label}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-ink">{val ?? <span className="text-ink-2 italic font-normal text-xs">Not set</span>}</span>
                  {isAdmin && (
                    <FactEditor
                      employeeId={emp.id}
                      tenantId={claims.tenant_id}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* History Timeline */}
        <section>
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">History</h2>
          {facts.length === 0 ? (
            <p className="text-sm text-ink-2 italic">No recorded history.</p>
          ) : (
            <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
              {facts.map((f) => (
                <div key={f.id} className="px-5 py-3 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-medium text-ink capitalize">{f.fact_type}</span>: {' '}
                    <span className="text-ink-2">{JSON.stringify(f.value)}</span>
                  </div>
                  <span className="text-ink-2 mono">
                    {f.valid_from} &rarr; {f.valid_to ?? 'present'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
