'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, SelectField } from '@/components/ui';
import { evaluateLeaveRequest, type PolicyRules } from '@/lib/policy';
import { submitLeaveRequest } from '../actions';

interface Policy {
  id: string;
  account: string;
  name: string;
  rules: Record<string, unknown>;
}

interface Props {
  employeeId: string;
  tenantId: string;
  policies: Policy[];
  balanceMap: Record<string, string>;
  defaultAccount?: string;
}

const ACCOUNT_LABELS: Record<string, string> = {
  'leave:casual':  'Casual Leave',
  'leave:sick':    'Sick Leave',
  'leave:earned':  'Earned Leave',
  'leave:compoff': 'Comp-off',
  'leave:maternity': 'Maternity Leave',
  'leave:paternity': 'Paternity Leave',
};

function workingDaysBetween(from: string, to: string): number {
  const start = new Date(from);
  const end = new Date(to);
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export function LeaveRequestForm({ employeeId, tenantId, policies, balanceMap, defaultAccount }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  const [account, setAccount]         = useState(defaultAccount || (policies[0]?.account ?? ''));
  const [fromDate, setFromDate]       = useState(today);
  const [toDate, setToDate]           = useState(today);
  const [halfDay, setHalfDay]         = useState('');
  const [reason, setReason]           = useState('');
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [verdict, setVerdict]         = useState<ReturnType<typeof evaluateLeaveRequest> | null>(null);

  const selectedPolicy = policies.find(p => p.account === account);
  const balance = balanceMap[account] ?? '0.00';
  const days = halfDay ? 0.5 : workingDaysBetween(fromDate, toDate);

  useEffect(() => {
    if (!selectedPolicy || !fromDate || !toDate) { setVerdict(null); return; }
    const result = evaluateLeaveRequest({
      balance,
      requested_days: days,
      from_date: fromDate,
      to_date: toDate,
      policy: selectedPolicy.rules as PolicyRules,
    });
    setVerdict(result);
  }, [account, fromDate, toDate, halfDay, balance, days, selectedPolicy]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPolicy) { setError('Select a leave type.'); return; }
    if (days <= 0) { setError('From date must be before or equal to to date.'); return; }
    setError('');
    setLoading(true);
    try {
      await submitLeaveRequest({
        employeeId,
        tenantId,
        account,
        policyId: selectedPolicy.id,
        fromDate,
        toDate,
        days,
        halfDay: halfDay || null,
        reason,
        verdict: verdict ?? { eligible: false, shortfall: 0, warnings: [], will_go_negative: false, convert_to_lop: false },
      });
      router.push('/requests');
    } catch {
      setError('Failed to submit. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const policyOptions = policies.map(p => ({ value: p.account, label: ACCOUNT_LABELS[p.account] ?? p.account }));

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Leave type */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <SelectField
          label="Leave type"
          value={account}
          onChange={e => { setAccount(e.target.value); setHalfDay(''); }}
          options={policyOptions}
        />
        {account && (
          <div className="flex items-center gap-3 p-3 bg-paper-0 rounded border border-rule">
            <div>
              <p className="text-xs text-ink-2">Current balance</p>
              <p className="text-lg font-medium text-ink mono">{parseFloat(balance).toFixed(1)} <span className="text-xs text-ink-2 font-normal">days</span></p>
            </div>
          </div>
        )}
      </div>

      {/* Dates */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">From</label>
            <input
              type="date"
              value={fromDate}
              min={today}
              onChange={e => { setFromDate(e.target.value); if (e.target.value > toDate) setToDate(e.target.value); }}
              className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal focus:border-signal transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">To</label>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal focus:border-signal transition-colors"
            />
          </div>
        </div>

        {fromDate === toDate && (
          <SelectField
            label="Half day"
            value={halfDay}
            onChange={e => setHalfDay(e.target.value)}
            options={[
              { value: '',       label: 'Full day' },
              { value: 'first',  label: 'First half' },
              { value: 'second', label: 'Second half' },
            ]}
          />
        )}

        {days > 0 && (
          <p className="text-xs text-ink-2">
            {days} working day{days !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Reason */}
      <div className="bg-paper-1 border border-rule rounded p-5">
        <label className="block text-xs font-medium text-ink-2 mb-1.5">Reason (optional)</label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink resize-none focus:outline-none focus:ring-1 focus:ring-signal focus:border-signal transition-colors"
          placeholder="Add context for your manager…"
        />
      </div>

      {/* Live verdict */}
      {verdict && days > 0 && (
        <div className={`rounded p-4 text-sm border ${verdict.eligible ? 'bg-[#E8F3EF] border-signal' : 'bg-[#F9EDED] border-flag'}`}>
          <p className={`font-medium ${verdict.eligible ? 'text-signal' : 'text-flag'}`}>
            {verdict.eligible ? 'Eligible to submit' : 'Cannot submit — insufficient balance'}
          </p>
          {verdict.shortfall > 0 && (
            <p className="text-xs mt-1 text-ink-2">Shortfall: {verdict.shortfall} day(s)</p>
          )}
          {verdict.convert_to_lop && (
            <p className="text-xs mt-1 text-ink-2">{verdict.shortfall} day(s) will be Loss of Pay</p>
          )}
          {verdict.warnings.map((w, i) => (
            <p key={i} className="text-xs mt-1 text-ink-2">· {w}</p>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-flag">{error}</p>}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          variant="primary"
          loading={loading}
          disabled={verdict !== null && !verdict.eligible && !verdict.convert_to_lop}
        >
          Submit request
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}
