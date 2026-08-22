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
      // Specific, actionable error copy — never vague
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
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 500, margin: 0, color: 'var(--ink)' }}>
        Sign in
      </h2>

      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        autoComplete="email"
        placeholder="you@company.com"
      />

      <Input
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        autoComplete="current-password"
        error={error}
      />

      <Button type="submit" loading={loading} style={{ width: '100%', marginTop: 8 }}>
        Sign in
      </Button>

      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', textAlign: 'center', margin: 0 }}>
        No account?{' '}
        <Link href="/sign-up" style={{ color: 'var(--signal)', textDecoration: 'none' }}>
          Register here
        </Link>
      </p>
    </form>
  );
}
