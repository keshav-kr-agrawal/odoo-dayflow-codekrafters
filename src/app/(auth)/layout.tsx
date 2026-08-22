import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-paper-0">

      {/* ── Left branding panel (hidden on mobile) ─────────────────────── */}
      <div className="hidden md:flex md:w-[420px] lg:w-[480px] flex-shrink-0 flex-col justify-between bg-paper-1 border-r border-rule p-10 lg:p-14">
        {/* Logo */}
        <div>
          <div className="flex items-center gap-2 mb-8">
            <DayflowMark />
            <span className="text-base font-medium text-ink">Dayflow</span>
          </div>
          <h2 className="text-2xl font-medium text-ink leading-snug">
            Every workday,<br />perfectly aligned.
          </h2>
          <p className="mt-3 text-sm text-ink-2 leading-relaxed max-w-xs">
            The HRMS where every balance is traceable — click any number and see exactly how it was calculated.
          </p>
        </div>

        {/* Feature list */}
        <ul className="space-y-4 mb-8">
          {[
            'Append-only ledger — no silent edits',
            'Leave balance you can actually explain',
            'Payroll that shows its workings',
            'Every approval timestamped and attributed',
          ].map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-ink-2">
              <span className="mt-0.5 text-signal flex-shrink-0">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                  <path d="M2.5 7l3.5 3.5 5.5-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              {item}
            </li>
          ))}
        </ul>

        {/* Footer */}
        <p className="text-xs text-ink-2">
          Built for companies of 20–500 people.
        </p>
      </div>

      {/* ── Right form panel ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10">
        {/* Mobile logo */}
        <div className="md:hidden flex items-center gap-2 mb-8 self-start">
          <DayflowMark />
          <span className="text-base font-medium text-ink">Dayflow</span>
        </div>

        <div className="w-full max-w-sm animate-slide-up">
          {children}
        </div>
      </div>
    </div>
  );
}

function DayflowMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
      <rect width="28" height="28" rx="6" fill="var(--signal)" />
      {/* Simplified "D" + flow lines mark */}
      <rect x="8" y="8" width="2" height="12" rx="1" fill="white" />
      <rect x="8" y="8" width="8" height="2" rx="1" fill="white" />
      <rect x="14" y="8" width="2" height="12" rx="1" fill="white" opacity="0.7" />
      <rect x="8" y="18" width="8" height="2" rx="1" fill="white" />
      <rect x="18" y="12" width="2" height="4" rx="1" fill="white" opacity="0.5" />
    </svg>
  );
}
