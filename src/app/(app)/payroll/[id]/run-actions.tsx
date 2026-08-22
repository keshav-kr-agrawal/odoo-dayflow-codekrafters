'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { lockPayrollRun, processPayrollRun } from '../actions';

interface Props {
  run: { id: string; status: string; tenant_id: string };
}

export function RunActions({ run }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLock() {
    setLoading(true); setError('');
    try { await lockPayrollRun(run.id, run.tenant_id); router.refresh(); }
    catch { setError('Failed to lock run.'); }
    finally { setLoading(false); }
  }

  async function handleProcess() {
    setLoading(true); setError('');
    try { await processPayrollRun(run.id, run.tenant_id); router.refresh(); }
    catch { setError('Processing failed. Check run details.'); }
    finally { setLoading(false); }
  }

  if (run.status === 'done') {
    return <p className="text-sm text-signal">Run complete. Payslips are frozen.</p>;
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {run.status === 'draft' && (
        <Button variant="primary" onClick={handleLock} loading={loading}>Lock payroll</Button>
      )}
      {run.status === 'locked' && (
        <Button variant="primary" onClick={handleProcess} loading={loading}>Process &amp; generate payslips</Button>
      )}
      {error && <p className="text-sm text-flag">{error}</p>}
      <p className="text-xs text-ink-2">
        {run.status === 'draft' && 'Lock attendance data before processing.'}
        {run.status === 'locked' && 'LOP is computed from the ledger. Payslips will be frozen on completion.'}
      </p>
    </div>
  );
}
