'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Input, Button } from '@/components/ui';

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

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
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
    const { error: authError } = await supabase.auth.signUp({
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

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 500, color: 'var(--ink)' }}>
          Check your inbox
        </h2>
        <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)' }}>
          We sent a confirmation link to <strong>{form.email}</strong>. Open it to activate your account.
        </p>
        <Link href="/sign-in" style={{ color: 'var(--signal)', fontSize: 'var(--text-sm)' }}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 500, margin: 0, color: 'var(--ink)' }}>
        Create account
      </h2>

      <Input label="Full name" type="text" value={form.fullName} onChange={set('fullName')} required />
      <Input label="Employee ID" type="text" value={form.employeeCode} onChange={set('employeeCode')} required placeholder="EMP-001" />
      <Input label="Work email" type="email" value={form.email} onChange={set('email')} required />
      <Input label="Password" type="password" value={form.password} onChange={set('password')} required />
      <Input label="Confirm password" type="password" value={form.confirmPassword} onChange={set('confirmPassword')} required error={error} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--ink)' }}>
          Role
        </label>
        <select value={form.role} onChange={set('role')} style={{ width: '100%' }}>
          <option value="employee">Employee</option>
          <option value="hr_officer">HR Officer</option>
        </select>
      </div>

      <Button type="submit" loading={loading} style={{ width: '100%', marginTop: 8 }}>
        Create account
      </Button>

      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', textAlign: 'center', margin: 0 }}>
        Already registered?{' '}
        <Link href="/sign-in" style={{ color: 'var(--signal)', textDecoration: 'none' }}>
          Sign in
        </Link>
      </p>
    </form>
  );
}
