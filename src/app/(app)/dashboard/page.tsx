import { getJwtClaims } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { StatChip, Badge, EmptyState } from '@/components/ui';
import { MobileHeader } from '@/components/nav';
import { db } from '@/lib/db';
import { employees, balanceProjections, leaveRequests } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';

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
        .orderBy(desc(leaveRequests.created_at)).limit(3)
    : [];

  return (
    <>
      <MobileHeader title="Today" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-2xl font-medium text-ink">{greeting}, {firstName}.</h1>
          <p className="text-sm text-ink-2 mt-1">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Check-in card */}
        <CheckInCard />

        {/* Balance chips */}
        <section className="mt-8">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">
            Leave balances
          </h2>
          {balances.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {balances.map((b) => (
                <StatChip
                  key={b.account}
                  label={ACCOUNT_LABELS[b.account] ?? b.account}
                  value={parseFloat(b.balance).toFixed(1)}
                  unit="days"
                  tone={parseFloat(b.balance) <= 0 ? 'negative' : 'neutral'}
                  href={`/requests/new?account=${encodeURIComponent(b.account)}`}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['Casual leave', 'Sick leave', 'Earned leave', 'Comp-off'].map((label) => (
                <StatChip key={label} label={label} value="—" unit="days" tone="neutral" />
              ))}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section className="mt-8">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider mb-3">
            Quick actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_ACTIONS.map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                href={href}
                className="flex flex-col items-center gap-2 p-4 bg-paper-1 border border-rule rounded hover:border-ink-2 transition-colors duration-120 text-center group"
              >
                <div className="w-9 h-9 rounded-full bg-paper-0 flex items-center justify-center group-hover:bg-[#E8F3EF] transition-colors duration-120 text-ink-2 group-hover:text-signal">
                  <Icon />
                </div>
                <span className="text-xs font-medium text-ink leading-tight">{label}</span>
              </a>
            ))}
          </div>
        </section>

        {/* Pending requests */}
        <section className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">
              Your requests
            </h2>
            <a href="/requests" className="text-xs text-signal hover:underline">View all</a>
          </div>
          <div className="bg-paper-1 border border-rule rounded">
            {recentRequests.length === 0 ? (
              <EmptyState
                icon={<InboxIcon />}
                title="No pending requests"
                body="Your team calendar is clear. Submit a request when you need time off."
              />
            ) : (
              <div className="divide-y divide-rule">
                {recentRequests.map((req) => (
                  <a key={req.id} href={`/requests/${req.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper-0 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-ink">{(req.account.split(':')[1] ?? 'leave').charAt(0).toUpperCase() + (req.account.split(':')[1] ?? 'leave').slice(1)} leave</p>
                      <p className="text-xs text-ink-2 mono">{req.from_date} · {req.days}d</p>
                    </div>
                    <Badge status={STATUS_BADGE[req.status] ?? 'draft'} />
                  </a>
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
    <div className="bg-paper-1 border border-rule rounded p-5">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs text-ink-2 uppercase tracking-wider font-medium mb-1">Current time</p>
          <p className="mono text-2xl font-medium text-ink">{timeStr}</p>
          <p className="text-xs text-ink-2 mt-1">Not checked in today</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <a
            href="/attendance"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-signal text-white text-sm font-medium rounded hover:opacity-90 transition-opacity"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <circle cx="7" cy="7" r="5.5" stroke="white" strokeWidth="1.5" />
              <circle cx="7" cy="7" r="2" fill="white" />
            </svg>
            Start day
          </a>
        </div>
      </div>

      {/* Day bar — simplified placeholder */}
      <div className="mt-4 pt-4 border-t border-rule">
        <div className="flex items-center gap-1 text-xs text-ink-2">
          <span>09:00</span>
          <div className="flex-1 h-4 bg-paper-0 rounded-sm border border-rule relative overflow-hidden mx-2">
            <div className="absolute inset-0 flex items-center">
              <div className="h-full bg-[#E8F3EF] opacity-60 w-0 transition-all duration-300" style={{ width: '0%' }} />
            </div>
          </div>
          <span>18:00</span>
        </div>
        <p className="text-xs text-ink-2 mt-1.5">Day starts when you check in via the Attendance page.</p>
      </div>
    </div>
  );
}

// ── Quick action definitions ───────────────────────────────────────────────
const QUICK_ACTIONS = [
  { label: 'Take time off',    href: '/requests?type=leave',        icon: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M9 2v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><circle cx="9" cy="10" r="7" stroke="currentColor" strokeWidth="1.5"/></svg> },
  { label: 'Work from home',   href: '/requests?type=wfh',          icon: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M3 8l6-5 6 5v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M7 16v-5h4v5" stroke="currentColor" strokeWidth="1.25"/></svg> },
  { label: 'Fix attendance',   href: '/requests?type=regularise',   icon: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M3 9h12M3 5h12M3 13h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
  { label: 'Comp-off claim',   href: '/requests?type=compoff',      icon: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden><circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="M9 6v3l2 1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/></svg> },
];

function InboxIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="4" y="4" width="24" height="24" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 19h6l3 4h6l3-4h6" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}
