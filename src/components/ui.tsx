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
      <label htmlFor={inputId} className="text-xs font-bold text-ink-2 uppercase tracking-wider">
        {label}
      </label>
      {hint && <p className="text-xs text-ink-2 -mt-0.5">{hint}</p>}
      <input
        id={inputId}
        className={[
          'rounded-lg border border-rule bg-paper-1 px-3.5 py-2 text-sm text-ink outline-none transition-all duration-150',
          'focus:border-signal focus:ring-2 focus:ring-signal/15',
          error ? '!border-flag focus:!border-flag focus:!ring-flag/20' : '',
          className,
        ].join(' ')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <span id={`${inputId}-error`} className="text-xs text-flag flex items-center gap-1 mt-0.5" role="alert">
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
      <label htmlFor={selectId} className="text-xs font-bold text-ink-2 uppercase tracking-wider">
        {label}
      </label>
      <select
        id={selectId}
        className={[
          'rounded-lg border border-rule bg-paper-1 px-3.5 py-2 text-sm text-ink outline-none transition-all duration-150',
          'focus:border-signal focus:ring-2 focus:ring-signal/15',
          error ? '!border-flag' : '',
        ].join(' ')}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      >
        {options.map(({ value, label: optLabel }) => (
          <option key={value} value={value}>{optLabel}</option>
        ))}
      </select>
      {error && (
        <span className="text-xs text-flag mt-0.5" role="alert">{error}</span>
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
  primary: 'bg-signal text-white border-transparent hover:bg-[#154636] active:scale-[0.99] shadow-xs',
  ghost:   'bg-paper-1 text-ink border-rule hover:bg-paper-0 hover:border-ink-2 active:scale-[0.99]',
  danger:  'bg-flag text-white border-transparent hover:opacity-95 active:scale-[0.99] shadow-xs',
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
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium border',
        'transition-all duration-150 cursor-pointer select-none',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none',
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
          <span>Processing…</span>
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
  approved: 'bg-[#E8F3EF] text-signal border-[#A7F3D0]',
  pending:  'bg-[#FBF3E4] text-pending border-[#FDE68A]',
  rejected: 'bg-[#F5E8E8] text-flag border-[#FECDD3]',
  draft:    'bg-paper-1 text-ink-2 border-rule',
  active:   'bg-[#E8F3EF] text-signal border-[#A7F3D0]',
  inactive: 'bg-paper-1 text-ink-2 border-rule',
};

const BADGE_DOT: Record<BadgeStatus, string> = {
  approved: 'bg-[#10B981]',
  pending:  'bg-[#F59E0B]',
  rejected: 'bg-[#F43F5E]',
  draft:    'bg-[#9CA3AF]',
  active:   'bg-[#10B981]',
  inactive: 'bg-[#9CA3AF]',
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BADGE_CLASSES[status]}`}
      aria-label={`Status: ${BADGE_LABELS[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${BADGE_DOT[status]}`} />
      {BADGE_LABELS[status]}
    </span>
  );
}

// ── Card ─────────────────────────────────────────────────────────────────
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-paper-1 border border-rule rounded-xl shadow-2xs p-5 ${className}`}>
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
      <span className="text-[11px] text-ink-2 font-bold uppercase tracking-wider">{label}</span>
      <span className={`mono text-2xl font-bold ${TONE_CLASSES[tone]}`}>
        {value}
        {unit && <span className="text-xs text-ink-2 font-medium ml-1">{unit}</span>}
      </span>
    </>
  );

  const cls = [
    'flex flex-col gap-1 px-4 py-3 bg-paper-1 border border-rule rounded-xl shadow-2xs text-left transition-all duration-150',
    interactive ? 'hover:border-signal/50 hover:shadow-xs cursor-pointer active:scale-[0.99]' : '',
  ].join(' ');

  if (href) return <Link href={href} prefetch={true} className={cls}>{inner}</Link>;
  if (onClick) return <button onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

// ── Empty state ───────────────────────────────────────────────────────────
export function EmptyState({ icon, title, body }: { icon?: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-3">
      {icon && <div className="text-ink-2 opacity-50 bg-paper-0 p-3 rounded-full">{icon}</div>}
      <p className="text-base font-bold text-ink">{title}</p>
      <p className="text-xs text-ink-2 max-w-xs leading-relaxed">{body}</p>
    </div>
  );
}
