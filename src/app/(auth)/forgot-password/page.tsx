'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Input, Button } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSent(true);
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-4">
        <div className="w-12 h-12 rounded-full bg-[#E8F3EF] flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path d="M2 5l8 7 8-7" stroke="var(--signal)" strokeWidth="1.5" strokeLinecap="round"/>
            <rect x="1.5" y="4.5" width="17" height="13" rx="1.5" stroke="var(--signal)" strokeWidth="1.5"/>
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-medium text-ink">Check your inbox</h2>
          <p className="text-sm text-ink-2 mt-2 max-w-xs">
            If an account exists for <strong className="text-ink">{email}</strong>, we sent a reset link.
          </p>
        </div>
        <Link href="/sign-in" className="text-sm text-signal hover:underline">Back to sign in</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-medium text-ink">Reset password</h1>
        <p className="text-sm text-ink-2 mt-1">Enter your email and we&apos;ll send a reset link.</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@company.com" />
        <Button type="submit" loading={loading} fullWidth>Send reset link</Button>
      </form>
      <hr />
      <p className="text-sm text-ink-2 text-center">
        <Link href="/sign-in" className="text-signal hover:underline">Back to sign in</Link>
      </p>
    </div>
  );
}
