'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Input, Button } from '@/components/ui';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

    if (authError) {
      if (authError.message.includes('Invalid login credentials')) {
        setError('Wrong email or password. Try again or reset your password.');
      } else if (authError.message.includes('Email not confirmed')) {
        setError('Check your inbox to confirm your email before signing in.');
      } else {
        setError(authError.message);
      }
      setLoading(false);
      return;
    }

    router.replace('/dashboard');
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-medium text-ink">Sign in</h1>
        <p className="text-sm text-ink-2 mt-1">Welcome back to your workspace.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          placeholder="you@company.com"
        />

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-ink" htmlFor="field-password">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-ink-2 hover:text-signal">
              Forgot password?
            </Link>
          </div>
          <input
            id="field-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className={error ? 'border-flag' : ''}
          />
          {error && (
            <span className="text-xs text-flag flex items-start gap-1 mt-0.5" role="alert">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="flex-shrink-0 mt-px" aria-hidden>
                <circle cx="6" cy="6" r="5.5" stroke="currentColor"/>
                <path d="M6 3.5v3M6 8.5h.01" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              {error}
            </span>
          )}
        </div>

        <Button type="submit" loading={loading} fullWidth className="mt-1">
          Sign in
        </Button>
      </form>

      <hr />

      <p className="text-sm text-ink-2 text-center">
        No account?{' '}
        <Link href="/sign-up" className="text-signal hover:underline font-medium">
          Create one
        </Link>
      </p>
    </div>
  );
}
