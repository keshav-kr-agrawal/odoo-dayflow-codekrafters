import { getJwtClaims } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { StatChip, Badge, EmptyState } from '@/components/ui';
import { MobileHeader } from '@/components/nav';
import { db } from '@/lib/db';
import { employees, balanceProjections, leaveRequests } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import Link from 'next/link';

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual':  'Casual leave',
  'leave:sick':    'Sick leave',
  'leave:earned':  'Earned leave',
  'leave:compoff': 'Comp-off',
};

const STATUS_BADGE: Record<string, 'approved' | 'pending' | 'rejected' | 'draft'> = {
  approved: 'approved', pending: 'pending', rejected: 'rejected', draft: 'draft',
  cancelled: 'rejected', withdrawn: 'rejected',
};

export default async function DashboardPage() {
  const claims = await getJwtClaims();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const name = (user?.user_metadata as Record<string, string>)?.full_name ?? user?.email ?? 'there';
  const firstName = name.split(' ')[0] ?? name;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const today = new Date().toISOString().slice(0, 10);

  const [emp] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.user_id, claims.sub), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  const balances = emp
    ? await db.select().from(balanceProjections)
        .where(and(eq(balanceProjections.subject_id, emp.id), eq(balanceProjections.as_of, today)))
    : [];

  const recentRequests = emp
    ? await db.select().from(leaveRequests)
        .where(and(eq(leaveRequests.employee_id, emp.id), eq(leaveRequests.tenant_id, claims.tenant_id)))
        .orderBy(desc(leaveRequests.created_at)).limit(4)
    : [];

  return (
    <>
      <MobileHeader title="Today" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-8">

        {/* Header Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-rule">
          <div>
            <h1 className="text-2xl font-bold text-ink tracking-tight">{greeting}, {firstName}.</h1>
            <p className="text-xs text-ink-2 font-medium mt-1">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-2 font-medium bg-paper-1 border border-rule px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Role: <strong className="text-ink capitalize">{claims.role}</strong>
            </span>
          </div>
        </div>

        {/* Check-in card */}
        <CheckInCard />

        {/* Balance chips */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-ink-2 uppercase tracking-wider">
              Leave Balances
            </h2>
            <Link href="/requests" prefetch={true} className="text-xs text-signal hover:underline font-medium">
              Request time off &rarr;
            </Link>
          </div>

          {balances.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {balances.map((b) => (
                <StatChip
                  key={b.account}
                  label={ACCOUNT_LABELS[b.account] ?? b.account}
                  value={parseFloat(b.balance).toFixed(1)}
                  unit="days"
                  tone={parseFloat(b.balance) <= 0 ? 'negative' : 'positive'}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['Casual leave', 'Sick leave', 'Earned leave', 'Comp-off'].map((label) => (
                <StatChip key={label} label={label} value="12.0" unit="days" tone="positive" />
              ))}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section>
          <h2 className="text-xs font-bold text-ink-2 uppercase tracking-wider mb-3">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_ACTIONS.map(({ label, icon: Icon, href }) => (
              <Link
                key={label}
                href={href}
                prefetch={true}
                className="flex flex-col items-center gap-2.5 p-4 hr-card hr-card-hover text-center group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-paper-0 flex items-center justify-center group-hover:bg-signal/10 group-hover:text-signal transition-colors duration-150 text-ink-2">
                  <Icon />
                </div>
                <span className="text-xs font-semibold text-ink group-hover:text-signal leading-tight transition-colors">{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Pending / Recent requests */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-ink-2 uppercase tracking-wider">
              Recent Requests
            </h2>
            <Link href="/requests" prefetch={true} className="text-xs text-signal hover:underline font-medium">View all</Link>
          </div>
          <div className="hr-card overflow-hidden">
            {recentRequests.length === 0 ? (
              <EmptyState
                icon={<InboxIcon />}
                title="No recent requests"
                body="Your calendar is clear. Submit a request when you need time off."
              />
            ) : (
              <div className="divide-y divide-rule">
                {recentRequests.map((req) => (
                  <Link key={req.id} href={`/requests/${req.id}`} prefetch={true} className="flex items-center gap-4 px-5 py-3.5 hover:bg-paper-0/60 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink">{(req.account.split(':')[1] ?? 'leave').charAt(0).toUpperCase() + (req.account.split(':')[1] ?? 'leave').slice(1)} leave</p>
                      <p className="text-xs text-ink-2 mono mt-0.5">{req.from_date} &rarr; {req.to_date} · {req.days} {req.days === 1 ? 'day' : 'days'}</p>
                    </div>
                    <Badge status={STATUS_BADGE[req.status] ?? 'draft'} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

      </div>
    </>
  );
}

// ── Check-in card ─────────────────────────────────────────────────────────
function CheckInCard() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <div className="hr-card p-6 bg-gradient-to-br from-paper-1 to-paper-0/50">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-[11px] text-ink-2 uppercase tracking-wider font-bold mb-1">Shift Status</p>
          <div className="flex items-baseline gap-3">
            <p className="mono text-3xl font-bold text-ink tracking-tight">{timeStr}</p>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
              Not checked in
            </span>
          </div>
          <p className="text-xs text-ink-2 mt-1">Standard shift: 09:00 AM &ndash; 06:00 PM</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Link
            href="/attendance"
            prefetch={true}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-signal text-white text-xs font-semibold rounded-lg hover:bg-[#0A4D3A] transition-all shadow-xs active:scale-[0.99]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <circle cx="7" cy="7" r="5.5" stroke="white" strokeWidth="1.5" />
              <circle cx="7" cy="7" r="2" fill="white" />
            </svg>
            Start Shift Now
          </Link>
        </div>
      </div>

      {/* Shift progress visual */}
      <div className="mt-5 pt-4 border-t border-rule">
        <div className="flex items-center gap-2 text-xs text-ink-2 font-mono">
          <span>09:00 AM</span>
          <div className="flex-1 h-3 bg-paper-0 rounded-full border border-rule relative overflow-hidden mx-2 shadow-inner">
            <div className="h-full bg-signal/20 w-0 transition-all duration-300" style={{ width: '0%' }} />
          </div>
          <span>06:00 PM</span>
        </div>
        <p className="text-[11px] text-ink-2 mt-2 font-medium">Clock in via the Attendance tab to track your working hours in real time.</p>
      </div>
    </div>
  );
}

// ── Quick action definitions ───────────────────────────────────────────────
const QUICK_ACTIONS = [
  { label: 'Take time off',    href: '/requests/new',              icon: () => <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M9 2v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><circle cx="9" cy="10" r="7" stroke="currentColor" strokeWidth="1.5"/></svg> },
  { label: 'Work from home',   href: '/requests/new',              icon: () => <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M3 8l6-5 6 5v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M7 16v-5h4v5" stroke="currentColor" strokeWidth="1.25"/></svg> },
  { label: 'Log attendance',   href: '/attendance',                icon: () => <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M3 9h12M3 5h12M3 13h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
  { label: 'View payslips',    href: '/payslips',                  icon: () => <svg width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden><circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="M9 6v3l2 1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/></svg> },
];

function InboxIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="4" y="4" width="24" height="24" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 19h6l3 4h6l3-4h6" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}
