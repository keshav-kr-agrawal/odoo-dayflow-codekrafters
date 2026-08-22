import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { employees, employmentFacts } from '@/db/schema';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { Badge } from '@/components/ui';
import Link from 'next/link';

export default async function TeamPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id;

  const roster = tenantId
    ? await db.select().from(employees).where(eq(employees.tenant_id, tenantId)).orderBy(desc(employees.created_at))
    : [];

  // Fetch current designations for all employees
  const designations = tenantId
    ? await db.select().from(employmentFacts).where(
        and(eq(employmentFacts.tenant_id, tenantId), eq(employmentFacts.fact_type, 'designation'), isNull(employmentFacts.valid_to))
      )
    : [];

  const designationMap = new Map(designations.map(d => [d.employee_id, (d.value as Record<string, string>)?.title ?? '']));

  return (
    <>
      <MobileHeader title="Team" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-medium text-ink">Team</h1>
          <span className="text-sm text-ink-2">{roster.length} {roster.length === 1 ? 'person' : 'people'}</span>
        </div>

        {roster.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No employees yet. Add team members to get started.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {roster.map((emp) => (
              <Link
                key={emp.id}
                href={`/team/${emp.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-paper-0 transition-colors duration-120 group"
              >
                <div className="w-9 h-9 rounded-full bg-signal flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-medium">
                    {emp.full_name[0]?.toUpperCase() ?? '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{emp.full_name}</p>
                  <p className="text-xs text-ink-2 truncate">
                    {designationMap.get(emp.id) ?? emp.email}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-xs text-ink-2 hidden sm:block">{emp.employee_code}</span>
                  <Badge status={emp.status === 'active' ? 'active' : 'inactive'}>
                    {emp.status}
                  </Badge>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2 group-hover:text-ink transition-colors" aria-hidden>
                    <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
