import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id;
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  const isAdmin = role === 'hr_officer' || role === 'admin';

  const [emp] = tenantId
    ? await db.select().from(employees).where(and(eq(employees.id, id), eq(employees.tenant_id, tenantId))).limit(1)
    : [];

  if (!emp) notFound();

  const facts = await db.select().from(employmentFacts)
    .where(and(eq(employmentFacts.employee_id, id), eq(employmentFacts.tenant_id, tenantId!)))
    .orderBy(desc(employmentFacts.valid_from));

  const currentFacts = new Map<string, typeof facts[number]>();
  for (const fact of facts) {
    if (!fact.valid_to && !currentFacts.has(fact.fact_type)) {
      currentFacts.set(fact.fact_type, fact);
    }
  }

  const salary = currentFacts.get('salary');
  const designation = currentFacts.get('designation');
  const department = currentFacts.get('department');
  const manager = currentFacts.get('manager');

  return (
    <>
      <MobileHeader title={emp.full_name} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-14 h-14 rounded-full bg-signal flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xl font-medium">
              {emp.full_name[0]?.toUpperCase() ?? '?'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-medium text-ink">{emp.full_name}</h1>
              <Badge status={emp.status === 'active' ? 'active' : 'inactive'}>{emp.status}</Badge>
            </div>
            <p className="text-sm text-ink-2 mt-1">
              {(designation?.value as Record<string,string>)?.title ?? 'No designation set'} · {emp.employee_code}
            </p>
            <p className="text-xs text-ink-2 mt-0.5">{emp.email}</p>
          </div>
        </div>

        {/* Current facts */}
        <section className="mb-8">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Current details</h2>
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            <FactRow label="Designation" value={(designation?.value as Record<string,string>)?.title} />
            <FactRow label="Department" value={(department?.value as Record<string,string>)?.name} />
            <FactRow label="Manager" value={(manager?.value as Record<string,string>)?.name} />
            <FactRow
              label="Salary"
              value={salary ? `₹${Number((salary.value as Record<string,string>)?.amount ?? 0).toLocaleString('en-IN')} / month` : undefined}
            />
          </div>
        </section>

        {/* Fact editor (admin only) */}
        {isAdmin && (
          <section className="mb-8">
            <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Edit effective-dated fact</h2>
            <FactEditor employeeId={emp.id} tenantId={tenantId!} />
          </section>
        )}

        {/* History */}
        <section>
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Fact history</h2>
          {facts.length === 0 ? (
            <div className="bg-paper-1 border border-rule rounded p-6 text-center">
              <p className="text-sm text-ink-2">No recorded facts yet.</p>
            </div>
          ) : (
            <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
              {facts.map((fact) => (
                <div key={fact.id} className="px-5 py-3 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-ink capitalize">{fact.fact_type}</p>
                    <p className="text-xs text-ink-2 truncate">{JSON.stringify(fact.value)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-ink-2 mono">{fact.valid_from}</p>
                    <p className="text-xs text-ink-2">→ {fact.valid_to ?? 'present'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function FactRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <span className="text-xs text-ink-2">{label}</span>
      <span className="text-sm text-ink">{value ?? <span className="text-ink-2 italic">Not set</span>}</span>
    </div>
  );
}
