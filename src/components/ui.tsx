'use client';

import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';

// ── Input ────────────────────────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, id, className = '', ...props }: InputProps) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-ink-2">
        {label}
      </label>
      {hint && <p className="text-xs text-ink-2 -mt-0.5">{hint}</p>}
      <input
        id={inputId}
        className={[
          error ? '!border-flag focus:!border-flag focus:!shadow-none' : '',
          className,
        ].join(' ')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <span id={`${inputId}-error`} className="text-xs text-flag flex items-center gap-1" role="alert">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
            <circle cx="6" cy="6" r="5.5" stroke="currentColor"/>
            <path d="M6 3.5v3M6 8.5h.01" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          {error}
        </span>
      )}
    </div>
  );
}

// ── Select ───────────────────────────────────────────────────────────────
interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export function SelectField({ label, error, id, options, ...props }: SelectFieldProps) {
  const selectId = id ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-xs font-medium text-ink-2">
        {label}
      </label>
      <select
        id={selectId}
        className={error ? 'border-flag' : ''}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      >
        {options.map(({ value, label: optLabel }) => (
          <option key={value} value={value}>{optLabel}</option>
        ))}
      </select>
      {error && (
        <span className="text-xs text-flag" role="alert">{error}</span>
      )}
    </div>
  );
}

// ── Button ───────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
  fullWidth?: boolean;
}

const BTN_VARIANTS = {
  primary: 'bg-signal text-white border-transparent hover:opacity-90',
  ghost:   'bg-transparent text-ink border-rule hover:bg-paper-0',
  danger:  'bg-flag text-white border-transparent hover:opacity-90',
};

const BTN_SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  fullWidth,
  children,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 rounded font-medium border',
        'transition-opacity duration-120 cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {loading ? (
        <>
          <Spinner size={14} />
          <span>Loading…</span>
        </>
      ) : children}
    </button>
  );
}

// ── Spinner ──────────────────────────────────────────────────────────────
export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className="animate-spin"
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// ── Badge ────────────────────────────────────────────────────────────────
type BadgeStatus = 'approved' | 'pending' | 'rejected' | 'draft' | 'active' | 'inactive';

const BADGE_CLASSES: Record<BadgeStatus, string> = {
  approved: 'bg-[#E8F3EF] text-signal',
  pending:  'bg-[#FBF3E4] text-pending',
  rejected: 'bg-[#F5E8E8] text-flag',
  draft:    'bg-paper-1 text-ink-2 border border-rule',
  active:   'bg-[#E8F3EF] text-signal',
  inactive: 'bg-paper-1 text-ink-2 border border-rule',
};

const BADGE_LABELS: Record<BadgeStatus, string> = {
  approved: 'Approved',
  pending:  'Pending',
  rejected: 'Rejected',
  draft:    'Draft',
  active:   'Active',
  inactive: 'Inactive',
};

export function Badge({ status }: { status: BadgeStatus }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${BADGE_CLASSES[status]}`}
      aria-label={`Status: ${BADGE_LABELS[status]}`}
    >
      {BADGE_LABELS[status]}
    </span>
  );
}

// ── Card ─────────────────────────────────────────────────────────────────
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-paper-1 border border-rule rounded ${className}`}>
      {children}
    </div>
  );
}

// ── Stat chip — clickable balance display ────────────────────────────────
interface StatChipProps {
  label: string;
  value: string | number;
  unit?: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'pending';
  onClick?: () => void;
  href?: string;
}

const TONE_CLASSES = {
  neutral:  'text-ink',
  positive: 'text-signal',
  negative: 'text-flag',
  pending:  'text-pending',
};

export function StatChip({ label, value, unit, tone = 'neutral', onClick, href }: StatChipProps) {
  const interactive = onClick || href;
  const inner = (
    <>
      <span className="text-xs text-ink-2 font-medium uppercase tracking-wide">{label}</span>
      <span className={`mono text-xl font-medium ${TONE_CLASSES[tone]}`}>
        {value}
        {unit && <span className="text-sm text-ink-2 ml-1">{unit}</span>}
      </span>
    </>
  );

  const cls = [
    'flex flex-col gap-0.5 px-4 py-3 bg-paper-1 border border-rule rounded text-left',
    interactive ? 'hover:border-ink-2 transition-colors duration-120 cursor-pointer' : '',
  ].join(' ');

  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  if (onClick) return <button onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

// ── Empty state ───────────────────────────────────────────────────────────
export function EmptyState({ icon, title, body }: { icon?: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center gap-3">
      {icon && <div className="text-ink-2 opacity-40">{icon}</div>}
      <p className="text-base font-medium text-ink">{title}</p>
      <p className="text-sm text-ink-2 max-w-xs">{body}</p>
    </div>
  );
}
