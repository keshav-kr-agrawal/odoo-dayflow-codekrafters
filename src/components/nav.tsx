'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const NAV_ITEMS = [
  { href: '/dashboard',   label: 'Today',     icon: IconToday },
  { href: '/requests',    label: 'Requests',  icon: IconInbox },
  { href: '/attendance',  label: 'Attendance',icon: IconClock },
  { href: '/payslips',    label: 'Payslips',  icon: IconDoc },
  { href: '/profile',     label: 'Profile',   icon: IconPerson },
];

const ADMIN_ITEMS = [
  { href: '/team',        label: 'Team Directory', icon: IconTeam },
  { href: '/approvals',   label: 'Approvals',      icon: IconApprove },
  { href: '/policies',    label: 'Policies',       icon: IconPolicy },
  { href: '/payroll',     label: 'Payroll',        icon: IconPayroll },
];

interface NavProps {
  userEmail?: string;
  role?: string;
}

export function Sidebar({ userEmail, role }: NavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isAdmin = role === 'hr_officer' || role === 'admin';

  async function signOut() {
    setSigningOut(true);
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace('/sign-in');
  }

  return (
    <aside className="hidden lg:flex flex-col w-60 xl:w-64 flex-shrink-0 bg-paper-1 border-r border-rule h-screen sticky top-0 shadow-2xs">
      {/* Workspace Brand Header */}
      <div className="px-5 py-4 border-b border-rule flex items-center justify-between">
        <div className="flex items-center gap-3">
          <DayflowMark />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-ink leading-tight">Dayflow HR</span>
            <span className="text-[10px] font-medium text-ink-2 flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Enterprise Workspace
            </span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        <div>
          <div className="mb-2 px-2">
            <span className="text-[10px] text-ink-2 font-bold uppercase tracking-wider">Main</span>
          </div>
          <NavSection items={NAV_ITEMS} pathname={pathname} />
        </div>

        {isAdmin && (
          <div>
            <div className="mb-2 px-2">
              <span className="text-[10px] text-ink-2 font-bold uppercase tracking-wider">Administration</span>
            </div>
            <NavSection items={ADMIN_ITEMS} pathname={pathname} />
          </div>
        )}
      </nav>

      {/* User Footer */}
      <div className="border-t border-rule p-3 bg-paper-0/50">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-signal text-white flex items-center justify-center font-semibold text-xs flex-shrink-0 shadow-2xs">
            {userEmail?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink truncate">{userEmail}</p>
            <p className="text-[10px] text-ink-2 capitalize font-medium">{role ?? 'employee'}</p>
          </div>
        </div>
        <button
          onClick={signOut}
          disabled={signingOut}
          className="w-full mt-1.5 text-left px-2 py-1.5 text-xs font-medium text-ink-2 hover:text-flag hover:bg-paper-1 rounded-md transition-colors duration-150 cursor-pointer flex items-center gap-2"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
            <path d="M5 2H3a1 1 0 00-1 1v8a1 1 0 001 1h2M9.5 4.5L12 7m0 0l-2.5 2.5M12 7H5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </aside>
  );
}

function NavSection({ items, pathname }: {
  items: typeof NAV_ITEMS;
  pathname: string;
}) {
  return (
    <ul className="space-y-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/');
        return (
          <li key={href}>
            <Link
              href={href}
              prefetch={true}
              className={[
                'flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 relative',
                active
                  ? 'bg-signal/10 text-signal font-semibold'
                  : 'text-ink-2 hover:text-ink hover:bg-paper-0',
              ].join(' ')}
            >
              {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-signal" />}
              <Icon active={active} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// ── Mobile header ─────────────────────────────────────────────────────────
export function MobileHeader({ title }: { title: string }) {
  return (
    <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-paper-1 border-b border-rule sticky top-0 z-10">
      <div className="flex items-center gap-2.5">
        <DayflowMark size={22} />
        <span className="text-sm font-semibold text-ink">{title}</span>
      </div>
    </header>
  );
}

// ── Mobile bottom nav ─────────────────────────────────────────────────────
export function BottomNav() {
  const pathname = usePathname();
  const mobileItems = NAV_ITEMS.slice(0, 5);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-10 bg-paper-1 border-t border-rule shadow-lg">
      <ul className="flex">
        {mobileItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                prefetch={true}
                className={[
                  'flex flex-col items-center gap-1 py-2 px-1 text-center transition-colors',
                  active ? 'text-signal font-semibold' : 'text-ink-2',
                ].join(' ')}
              >
                <Icon active={active} />
                <span className="text-[10px] font-medium leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ── Dayflow mark ──────────────────────────────────────────────────────────
function DayflowMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden>
      <rect width="28" height="28" rx="7" fill="var(--signal)" />
      <rect x="8" y="8" width="2" height="12" rx="1" fill="white" />
      <rect x="8" y="8" width="8" height="2" rx="1" fill="white" />
      <rect x="14" y="8" width="2" height="12" rx="1" fill="white" opacity="0.7" />
      <rect x="8" y="18" width="8" height="2" rx="1" fill="white" />
      <rect x="18" y="12" width="2" height="4" rx="1" fill="white" opacity="0.5" />
    </svg>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────
function IconToday({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M5 2v2M11 2v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M2 7h12" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

function IconInbox({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M2 9.5h3l1.5 2h3L11 9.5h3" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

function IconClock({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M8 5v3.5l2 1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconDoc({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M4 2h6l4 4v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M10 2v4h4M5.5 8.5h5M5.5 11h3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

function IconPerson({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M2.5 13c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinecap="round" />
    </svg>
  );
}

function IconTeam({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="5.5" cy="5" r="2" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <circle cx="10.5" cy="5" r="2" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M1 13c0-2 2-3.5 4.5-3.5S10 11 10 13" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinecap="round" />
      <path d="M10.5 9.5c2.5 0 4.5 1.5 4.5 3.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinecap="round" />
    </svg>
  );
}

function IconApprove({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M2 8.5l3.5 3.5 8.5-8" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPayroll({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} />
      <path d="M8 5.5v5M6 7l2-1.5L10 7M6 9l2 1.5L10 9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPolicy({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M8 2L3 4.5v4C3 11.5 5.5 14 8 14s5-2.5 5-5.5v-4L8 2z" stroke="currentColor" strokeWidth={active ? 1.75 : 1.5} strokeLinejoin="round" />
      <path d="M6 8l1.5 1.5L10 6" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
