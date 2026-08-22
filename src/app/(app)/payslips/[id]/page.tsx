import { notFound } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { payslips, employees } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface Props { params: Promise<{ id: string }> }

export default async function PayslipDetailPage({ params }: Props) {
  const { id } = await params;
  const claims = await getJwtClaims();

  const [slip] = await db.select().from(payslips)
    .where(and(eq(payslips.id, id), eq(payslips.tenant_id, claims.tenant_id))).limit(1);
  if (!slip) notFound();

  const [emp] = await db.select().from(employees).where(eq(employees.id, slip.employee_id)).limit(1);

  const breakdown = (slip.breakdown || { earnings: [], deductions: [] }) as {
    earnings: Array<{ label: string; amount: number }>;
    deductions: Array<{ label: string; amount: number }>;
  };

  return (
    <>
      <MobileHeader title="Payslip" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-paper-1 border border-rule rounded p-6">
          <div className="flex items-center justify-between border-b border-rule pb-4 mb-6">
            <div>
              <h1 className="text-xl font-medium text-ink">
                {MONTHS[slip.period_month - 1]} {slip.period_year} Payslip
              </h1>
              <p className="text-xs text-ink-2 mt-0.5">{emp?.full_name ?? 'Employee'} · {emp?.employee_code}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-ink-2 uppercase tracking-wider block">Net Pay</span>
              <span className="text-2xl font-medium text-ink mono">₹{Number(slip.net).toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Earnings</h2>
              <div className="space-y-2">
                {(breakdown.earnings || []).map(e => (
                  <div key={e.label} className="flex justify-between text-sm">
                    <span className="text-ink-2">{e.label}</span>
                    <span className="text-ink mono">₹{e.amount.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">Deductions</h2>
              <div className="space-y-2">
                {(breakdown.deductions || []).map(d => (
                  <div key={d.label} className="flex justify-between text-sm">
                    <span className="text-ink-2">{d.label}</span>
                    <span className="text-ink mono">₹{d.amount.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-rule flex justify-between items-center text-sm font-medium">
            <span>Total Net Pay</span>
            <span className="mono text-lg text-ink">₹{Number(slip.net).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </>
  );
}
