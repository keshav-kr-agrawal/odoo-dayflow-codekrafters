import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { payslips, employees } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface Props { params: Promise<{ id: string }> }

export default async function PayslipDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const [slip] = await db.select().from(payslips)
    .where(and(eq(payslips.id, id), eq(payslips.tenant_id, tenantId))).limit(1);
  if (!slip) notFound();

  const [emp] = await db.select().from(employees).where(eq(employees.id, slip.employee_id)).limit(1);

  const breakdown = slip.breakdown as {
    earnings: Array<{ label: string; amount: number }>;
    deductions: Array<{ label: string; amount: number }>;
  };

  return (
    <>
      <MobileHeader title="Payslip" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-paper-1 border border-rule rounded p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-ink-2 uppercase tracking-wider mb-1">Payslip</p>
              <p className="text-xl font-medium text-ink">{MONTHS[(slip.period_month ?? 1) - 1]} {slip.period_year}</p>
              <p className="text-sm text-ink-2 mt-1">{emp?.full_name ?? 'Unknown'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-ink-2">Net pay</p>
              <p className="text-2xl font-medium text-ink mono">₹{Number(slip.net).toLocaleString('en-IN')}</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-rule grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-ink-2">Working days</p>
              <p className="text-sm font-medium text-ink mono">{slip.working_days}</p>
            </div>
            <div>
              <p className="text-xs text-ink-2">Paid days</p>
              <p className="text-sm font-medium text-ink mono">{slip.paid_days}</p>
            </div>
            <div>
              <p className="text-xs text-ink-2">LOP days</p>
              <p className={`text-sm font-medium mono ${slip.lop_days > 0 ? 'text-flag' : 'text-ink'}`}>{slip.lop_days}</p>
            </div>
          </div>
        </div>

        {/* Earnings */}
        {breakdown?.earnings?.length > 0 && (
          <div className="bg-paper-1 border border-rule rounded mb-4">
            <div className="px-5 py-3 border-b border-rule">
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Earnings</h2>
            </div>
            <div className="divide-y divide-rule">
              {breakdown.earnings.map((e) => (
                <div key={e.label} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm text-ink">{e.label}</span>
                  <span className="text-sm text-ink mono">₹{Number(e.amount).toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-5 py-3 bg-paper-0">
                <span className="text-sm font-medium text-ink">Gross</span>
                <span className="text-sm font-medium text-ink mono">₹{Number(slip.gross).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        )}

        {/* Deductions */}
        {breakdown?.deductions?.length > 0 && (
          <div className="bg-paper-1 border border-rule rounded mb-4">
            <div className="px-5 py-3 border-b border-rule">
              <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Deductions</h2>
            </div>
            <div className="divide-y divide-rule">
              {breakdown.deductions.map((d) => (
                <div key={d.label} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm text-ink">{d.label}</span>
                  <span className="text-sm text-flag mono">-₹{Number(d.amount).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Net */}
        <div className="bg-paper-1 border border-rule rounded p-5 flex items-center justify-between">
          <span className="text-base font-medium text-ink">Net pay</span>
          <span className="text-xl font-medium text-ink mono">₹{Number(slip.net).toLocaleString('en-IN')}</span>
        </div>

        {slip.frozen_at && (
          <p className="text-xs text-ink-2 text-center mt-4">
            Frozen on {new Date(slip.frozen_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        )}
      </div>
    </>
  );
}
