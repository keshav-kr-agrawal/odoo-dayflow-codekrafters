'use client';

import type { ButtonHTMLAttributes, InputHTMLAttributes } from 'react';

// ── Input ────────────────────────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Input({ label, error, id, ...props }: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label
        htmlFor={inputId}
        style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--ink)' }}
      >
        {label}
      </label>
      <input id={inputId} {...props} />
      {error && (
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--flag)' }} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

// ── Button ───────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  loading?: boolean;
}

export function Button({ variant = 'primary', loading, children, disabled, ...props }: ButtonProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: '8px 16px',
    borderRadius: 4,
    fontSize: 'var(--text-base)',
    fontWeight: 500,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    border: '1px solid transparent',
    transition: 'opacity 120ms ease-out',
    opacity: disabled || loading ? 0.6 : 1,
  };

  const variants: Record<string, React.CSSProperties> = {
    primary: {
      background: 'var(--signal)',
      color: '#fff',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--ink)',
      border: '1px solid var(--rule)',
    },
  };

  return (
    <button style={{ ...base, ...variants[variant] }} disabled={disabled || loading} {...props}>
      {loading ? 'Loading…' : children}
    </button>
  );
}

// ── Badge ────────────────────────────────────────────────────────────────
type BadgeStatus = 'approved' | 'pending' | 'rejected' | 'draft' | 'active';

const BADGE_COLORS: Record<BadgeStatus, { bg: string; color: string }> = {
  approved: { bg: '#E8F3EF', color: 'var(--signal)' },
  pending:  { bg: '#FBF3E4', color: 'var(--pending)' },
  rejected: { bg: '#F5E8E8', color: 'var(--flag)' },
  draft:    { bg: 'var(--paper-1)', color: 'var(--ink-2)' },
  active:   { bg: '#E8F3EF', color: 'var(--signal)' },
};

const BADGE_LABELS: Record<BadgeStatus, string> = {
  approved: 'Approved',
  pending:  'Pending',
  rejected: 'Rejected',
  draft:    'Draft',
  active:   'Active',
};

export function Badge({ status }: { status: BadgeStatus }) {
  const { bg, color } = BADGE_COLORS[status];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 'var(--text-xs)',
        fontWeight: 500,
        background: bg,
        color,
      }}
      aria-label={`Status: ${BADGE_LABELS[status]}`}
    >
      {BADGE_LABELS[status]}
    </span>
  );
}
