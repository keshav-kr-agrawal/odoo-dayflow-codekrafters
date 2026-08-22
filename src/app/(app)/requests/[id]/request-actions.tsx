'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { approveLeaveRequest, rejectLeaveRequest } from '../actions';

export function RequestActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleApprove() {
    setLoading(true); setError('');
    try {
      await approveLeaveRequest(requestId);
      router.push('/approvals');
    } catch {
      setError('Failed to approve. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReject() {
    setLoading(true); setError('');
    try {
      await rejectLeaveRequest(requestId, note);
      router.push('/approvals');
    } catch {
      setError('Failed to reject. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {!rejecting ? (
        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={handleApprove} loading={loading}>Approve</Button>
          <Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">Rejection note</label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink resize-none focus:outline-none focus:ring-1 focus:ring-signal focus:border-signal transition-colors"
              placeholder="Optional note for the employee…"
            />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="danger" onClick={handleReject} loading={loading}>Confirm rejection</Button>
            <Button variant="ghost" onClick={() => setRejecting(false)}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-flag">{error}</p>}
    </div>
  );
}
