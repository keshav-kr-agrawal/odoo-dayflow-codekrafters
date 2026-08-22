'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Input, Button } from '@/components/ui';

export default function MfaPage() {
  const router = useRouter();
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [factorId, setFactorId] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'enroll' | 'verify'>('enroll');

  useEffect(() => {
    async function enroll() {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
      if (error || !data) {
        setError('Could not start MFA setup. Please sign in again.');
        return;
      }
      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
    }
    void enroll();
  }, []);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    const { data: challenge } = await supabase.auth.mfa.challenge({ factorId });

    if (!challenge) {
      setError('Could not issue MFA challenge. Try again.');
      setLoading(false);
      return;
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code,
    });

    if (verifyError) {
      setError('Wrong code. Check your authenticator app and try again.');
      setLoading(false);
      return;
    }

    router.replace('/dashboard');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 500, margin: 0, color: 'var(--ink)' }}>
          Set up two-factor authentication
        </h2>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', margin: '4px 0 0' }}>
          Required for HR Officer and Admin roles.
        </p>
      </div>

      {step === 'enroll' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', margin: 0 }}>
            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.).
          </p>
          {qrCode ? (
            <img src={qrCode} alt="MFA QR code" style={{ width: 180, height: 180, border: '1px solid var(--rule)', borderRadius: 4 }} />
          ) : (
            <div style={{ width: 180, height: 180, background: 'var(--paper-1)', border: '1px solid var(--rule)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)' }}>Loading…</span>
            </div>
          )}
          {secret && (
            <div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-2)', margin: '0 0 4px' }}>
                Or enter this key manually:
              </p>
              <code className="mono" style={{ fontSize: 'var(--text-sm)', wordBreak: 'break-all', color: 'var(--ink)' }}>
                {secret}
              </code>
            </div>
          )}
          <Button onClick={() => setStep('verify')} disabled={!qrCode}>
            I&rsquo;ve scanned it &mdash; continue
          </Button>
        </div>
      )}

      {step === 'verify' && (
        <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', margin: 0 }}>
            Enter the 6-digit code from your authenticator app to confirm setup.
          </p>
          <Input
            label="Authentication code"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
            autoFocus
            error={error}
          />
          <Button type="submit" loading={loading} style={{ width: '100%' }}>
            Verify and finish
          </Button>
        </form>
      )}
    </div>
  );
}
