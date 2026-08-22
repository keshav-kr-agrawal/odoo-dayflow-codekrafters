'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Button } from '@/components/ui';

export default function MfaPage() {
  const router = useRouter();
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [factorId, setFactorId] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'enroll' | 'verify'>('enroll');
  const [copied, setCopied] = useState(false);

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

  function copySecret() {
    void navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-medium text-ink">Two-factor authentication</h1>
        <p className="text-sm text-ink-2 mt-1">Required for HR Officer and Admin roles.</p>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2">
        {(['enroll', 'verify'] as const).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={[
              'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
              step === s || (s === 'enroll' && step === 'verify')
                ? 'bg-signal text-white'
                : 'bg-rule text-ink-2',
            ].join(' ')}>
              {s === 'enroll' && step === 'verify' ? (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M2 6l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              ) : i + 1}
            </div>
            <span className={`text-xs ${step === s ? 'text-ink font-medium' : 'text-ink-2'}`}>
              {s === 'enroll' ? 'Scan QR' : 'Verify code'}
            </span>
            {i < 1 && <div className="w-6 h-px bg-rule" />}
          </div>
        ))}
      </div>

      {step === 'enroll' && (
        <div className="flex flex-col gap-5 animate-fade-in">
          <p className="text-sm text-ink-2">
            Open your authenticator app (Google Authenticator, Authy, 1Password) and scan the code below.
          </p>

          {/* QR Code */}
          <div className="flex justify-center">
            {qrCode ? (
              <div className="p-3 bg-white border border-rule rounded inline-block">
                <img src={qrCode} alt="MFA QR code — scan with your authenticator app" width={160} height={160} />
              </div>
            ) : (
              <div className="w-[184px] h-[184px] bg-paper-1 border border-rule rounded flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-signal border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Manual entry */}
          {secret && (
            <div className="bg-paper-0 border border-rule rounded p-3">
              <p className="text-xs text-ink-2 mb-2">Or enter this key manually:</p>
              <div className="flex items-center gap-2">
                <code className="mono text-xs text-ink flex-1 break-all leading-relaxed">
                  {secret.match(/.{1,4}/g)?.join(' ')}
                </code>
                <button
                  onClick={copySecret}
                  className="flex-shrink-0 text-xs text-ink-2 hover:text-ink px-2 py-1 border border-rule rounded transition-colors duration-120"
                  type="button"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          <Button onClick={() => setStep('verify')} disabled={!qrCode} fullWidth>
            I&rsquo;ve scanned it — continue
          </Button>
        </div>
      )}

      {step === 'verify' && (
        <form onSubmit={handleVerify} className="flex flex-col gap-5 animate-fade-in">
          <p className="text-sm text-ink-2">
            Enter the 6-digit code shown in your authenticator app to confirm setup.
          </p>

          <div className="flex flex-col gap-1">
            <label htmlFor="totp-code" className="text-sm font-medium text-ink">
              Authentication code
            </label>
            <input
              id="totp-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
              autoFocus
              placeholder="000000"
              className={`mono text-center text-xl tracking-widest ${error ? 'border-flag' : ''}`}
              style={{ letterSpacing: '0.25em' }}
            />
            {error && (
              <span className="text-xs text-flag" role="alert">{error}</span>
            )}
          </div>

          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => { setStep('enroll'); setCode(''); setError(''); }} type="button">
              Back
            </Button>
            <Button type="submit" loading={loading} fullWidth>
              Verify and finish
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
