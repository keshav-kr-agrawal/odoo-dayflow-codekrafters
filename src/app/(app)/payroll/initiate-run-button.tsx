'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { initiatePayrollRun } from './actions';

interface Props { tenantId: string; year: number; month: number }

export function InitiateRunButton({ tenantId, year, month }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handle() {
    setLoading(true); setError('');
    try {
      await initiatePayrollRun({ tenantId, year, month });
      router.refresh();
    } catch {
      setError('Failed to initiate run.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button variant="primary" onClick={handle} loading={loading}>Initiate run</Button>
      {error && <p className="text-xs text-flag mt-1">{error}</p>}
    </div>
  );
}
