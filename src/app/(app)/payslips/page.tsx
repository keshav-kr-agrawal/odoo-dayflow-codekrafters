import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { employees, payslips } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import Link from 'next/link';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default async function PayslipsPage() {
  const claims = await getJwtClaims();

  const [emp] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.user_id, claims.sub), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  const slips = emp
    ? await db.select().from(payslips)
        .where(and(eq(payslips.employee_id, emp.id), eq(payslips.tenant_id, claims.tenant_id)))
        .orderBy(desc(payslips.period_year), desc(payslips.period_month))
    : [];

  return (
    <>
      <MobileHeader title="Payslips" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">Payslips</h1>
        {slips.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">No payslips available yet. Once your HR processes payroll, your slips will appear here.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {slips.map((slip) => (
              <div key={slip.id} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium text-ink">
                    {MONTHS[slip.period_month - 1]} {slip.period_year}
                  </p>
                  <p className="text-xs text-ink-2 mt-0.5 mono">
                    Gross ₹{Number(slip.gross).toLocaleString('en-IN')} · Deductions ₹{Number(slip.deductions).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-ink mono">
                    ₹{Number(slip.net).toLocaleString('en-IN')}
                  </span>
                  <Link href={`/payslips/${slip.id}`} className="text-xs text-signal hover:underline">
                    View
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
