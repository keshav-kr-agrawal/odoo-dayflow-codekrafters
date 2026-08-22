import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { employees, payslips } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import Link from 'next/link';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default async function PayslipsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const [emp] = user
    ? await db.select().from(employees).where(and(eq(employees.user_id, user.id), eq(employees.tenant_id, tenantId))).limit(1)
    : [];

  const slips = emp
    ? await db.select().from(payslips)
        .where(and(eq(payslips.employee_id, emp.id), eq(payslips.tenant_id, tenantId)))
        .orderBy(desc(payslips.period_year), desc(payslips.period_month))
    : [];

  return (
    <>
      <MobileHeader title="Payslips" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">Payslips</h1>
        {slips.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No payslips yet. They appear here once payroll is processed.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {slips.map((slip) => (
              <Link
                key={slip.id}
                href={`/payslips/${slip.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-paper-0 transition-colors duration-120 group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {MONTHS[(slip.period_month ?? 1) - 1]} {slip.period_year}
                  </p>
                  <p className="text-xs text-ink-2 mono mt-0.5">
                    {slip.paid_days}/{slip.working_days} days paid
                    {slip.lop_days > 0 && ` · LOP: ${slip.lop_days}`}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-medium text-ink mono">₹{Number(slip.net).toLocaleString('en-IN')}</p>
                  <p className="text-xs text-ink-2">net</p>
                </div>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-2 group-hover:text-ink transition-colors flex-shrink-0" aria-hidden>
                  <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
