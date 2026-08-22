'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Input, Button, SelectField } from '@/components/ui';

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    employeeCode: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'employee' as 'employee' | 'hr_officer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function field(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name: form.fullName,
          employee_code: form.employeeCode,
          role: form.role,
        },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (authData?.session) {
      router.push('/dashboard');
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div className="flex flex-col items-center text-center gap-4 py-4">
        <div className="w-12 h-12 rounded-full bg-[#E8F3EF] flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path d="M4 10l4.5 4.5 7.5-9" stroke="var(--signal)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-medium text-ink">Check your inbox</h2>
          <p className="text-sm text-ink-2 mt-2 max-w-xs">
            We sent a confirmation link to <strong className="text-ink">{form.email}</strong>. Open it to activate your account.
          </p>
        </div>
        <Link href="/sign-in" className="text-sm text-signal hover:underline mt-2">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-medium text-ink">Create account</h1>
        <p className="text-sm text-ink-2 mt-1">Get started with your workspace.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full name"
            type="text"
            value={form.fullName}
            onChange={field('fullName')}
            required
            autoComplete="name"
            placeholder="Priya Sharma"
          />
          <Input
            label="Employee ID"
            type="text"
            value={form.employeeCode}
            onChange={field('employeeCode')}
            required
            placeholder="EMP-001"
          />
        </div>

        <Input
          label="Work email"
          type="email"
          value={form.email}
          onChange={field('email')}
          required
          autoComplete="email"
          placeholder="you@company.com"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={field('password')}
            required
            autoComplete="new-password"
            placeholder="Min. 8 characters"
          />
          <Input
            label="Confirm password"
            type="password"
            value={form.confirmPassword}
            onChange={field('confirmPassword')}
            required
            autoComplete="new-password"
            placeholder="Repeat password"
            error={error}
          />
        </div>

        <SelectField
          label="Role"
          value={form.role}
          onChange={field('role')}
          options={[
            { value: 'employee', label: 'Employee' },
            { value: 'hr_officer', label: 'HR Officer' },
          ]}
        />

        <Button type="submit" loading={loading} fullWidth className="mt-1">
          Create account
        </Button>
      </form>

      <hr />

      <p className="text-sm text-ink-2 text-center">
        Already registered?{' '}
        <Link href="/sign-in" className="text-signal hover:underline font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
