'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, SelectField } from '@/components/ui';
import type { LeavePolicy } from '@/db/schema';
import { savePolicy } from './actions';
import { evaluateLeaveRequest, type PolicyRules } from '@/lib/policy';

const ACCOUNTS = [
  { value: 'leave:casual',    label: 'Casual Leave' },
  { value: 'leave:sick',      label: 'Sick Leave' },
  { value: 'leave:earned',    label: 'Earned Leave' },
  { value: 'leave:compoff',   label: 'Comp-off' },
  { value: 'leave:maternity', label: 'Maternity Leave' },
  { value: 'leave:paternity', label: 'Paternity Leave' },
];

const CREDIT_OPTIONS = [
  { value: 'jan_1',           label: 'Jan 1 (annual)' },
  { value: 'join_anniversary',label: 'Join anniversary' },
  { value: 'monthly',         label: 'Monthly' },
];

interface Props {
  tenantId: string;
  existing?: LeavePolicy;
}

export function PolicyForm({ tenantId, existing }: Props) {
  const router = useRouter();
  const rules = existing?.rules as PolicyRules | undefined;

  const [account, setAccount]               = useState(existing?.account ?? 'leave:casual');
  const [name, setName]                     = useState(existing?.name ?? '');
  const [effectiveFrom, setEffectiveFrom]   = useState(existing?.effective_from ?? new Date().toISOString().slice(0, 10));
  const [daysPerYear, setDaysPerYear]       = useState(String(rules?.accrual?.days_per_year ?? 12));
  const [accrualMethod, setAccrualMethod]   = useState<'fixed' | 'prorated'>(rules?.accrual?.method ?? 'prorated');
  const [creditOn, setCreditOn]             = useState<'join_anniversary' | 'jan_1' | 'monthly'>(rules?.accrual?.credit_on ?? 'monthly');
  const [carryAllowed, setCarryAllowed]     = useState(rules?.carry_forward?.allowed ?? false);
  const [carryMax, setCarryMax]             = useState(String(rules?.carry_forward?.max_days ?? ''));
  const [negAllowed, setNegAllowed]         = useState(rules?.negative_balance?.allowed ?? false);
  const [negMax, setNegMax]                 = useState(String(rules?.negative_balance?.max_deficit ?? ''));
  const [convertLop, setConvertLop]         = useState(rules?.negative_balance?.convert_to_lop ?? false);
  const [minDays, setMinDays]               = useState(String(rules?.constraints?.min_days ?? 1));
  const [maxConsec, setMaxConsec]           = useState(String(rules?.constraints?.max_consecutive ?? ''));
  const [halfDay, setHalfDay]               = useState(rules?.constraints?.half_day_allowed ?? true);
  const [sandwich, setSandwich]             = useState(rules?.constraints?.sandwich_rule ?? false);

  // Simulator state
  const [simBalance, setSimBalance]         = useState('5.00');
  const [simDays, setSimDays]               = useState('3');
  const [simResult, setSimResult]           = useState<ReturnType<typeof evaluateLeaveRequest> | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function buildRules(): PolicyRules {
    return {
      accrual: {
        method: accrualMethod as 'fixed' | 'prorated',
        days_per_year: Number(daysPerYear) || 0,
        credit_on: creditOn as NonNullable<PolicyRules['accrual']>['credit_on'],
      },
      carry_forward: {
        allowed: carryAllowed,
        max_days: carryAllowed && carryMax ? Number(carryMax) : undefined,
      },
      constraints: {
        min_days: Number(minDays) || 1,
        max_consecutive: maxConsec ? Number(maxConsec) : undefined,
        half_day_allowed: halfDay,
        sandwich_rule: sandwich,
      },
      negative_balance: {
        allowed: negAllowed,
        max_deficit: negAllowed && negMax ? Number(negMax) : undefined,
        convert_to_lop: negAllowed ? convertLop : false,
      },
    };
  }

  function simulate() {
    const result = evaluateLeaveRequest({
      balance: simBalance,
      requested_days: Number(simDays) || 0,
      from_date: new Date().toISOString().slice(0, 10),
      to_date: new Date().toISOString().slice(0, 10),
      policy: buildRules(),
    });
    setSimResult(result);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Policy name is required.'); return; }
    setLoading(true);
    try {
      await savePolicy({
        tenantId,
        existingId: existing?.id,
        account,
        name,
        effectiveFrom,
        rules: buildRules(),
        currentVersion: existing?.version ?? 0,
      });
      router.push('/policies');
    } catch {
      setError('Failed to save policy. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic info */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Basic</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField label="Leave account" value={account} onChange={e => setAccount(e.target.value)} options={ACCOUNTS} />
          <Input label="Policy name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Casual Leave FY2026" />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink-2 mb-1.5">Effective from</label>
          <input
            type="date"
            value={effectiveFrom}
            onChange={e => setEffectiveFrom(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal focus:border-signal transition-colors"
          />
        </div>
      </div>

      {/* Accrual */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Accrual</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Days per year" type="number" min="0" value={daysPerYear} onChange={e => setDaysPerYear(e.target.value)} />
          <SelectField label="Method" value={accrualMethod} onChange={e => setAccrualMethod(e.target.value as 'fixed' | 'prorated')}
            options={[{ value: 'prorated', label: 'Prorated' }, { value: 'fixed', label: 'Fixed' }]} />
          <SelectField label="Credit on" value={creditOn} onChange={e => setCreditOn(e.target.value as 'join_anniversary' | 'jan_1' | 'monthly')} options={CREDIT_OPTIONS} />
        </div>
      </div>

      {/* Carry forward */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Carry forward</h2>
          <Toggle checked={carryAllowed} onChange={setCarryAllowed} />
        </div>
        {carryAllowed && (
          <Input label="Max days (leave blank for unlimited)" type="number" min="0" value={carryMax} onChange={e => setCarryMax(e.target.value)} />
        )}
      </div>

      {/* Constraints */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Constraints</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Min days per request" type="number" min="0.5" step="0.5" value={minDays} onChange={e => setMinDays(e.target.value)} />
          <Input label="Max consecutive days (blank = unlimited)" type="number" min="1" value={maxConsec} onChange={e => setMaxConsec(e.target.value)} />
        </div>
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm text-ink">
            <Toggle checked={halfDay} onChange={setHalfDay} />
            Half-day allowed
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <Toggle checked={sandwich} onChange={setSandwich} />
            Sandwich rule
          </label>
        </div>
      </div>

      {/* Negative balance */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Negative balance</h2>
          <Toggle checked={negAllowed} onChange={setNegAllowed} />
        </div>
        {negAllowed && (
          <div className="space-y-4">
            <Input label="Max deficit days (blank = unlimited)" type="number" min="0" value={negMax} onChange={e => setNegMax(e.target.value)} />
            <label className="flex items-center gap-2 text-sm text-ink">
              <Toggle checked={convertLop} onChange={setConvertLop} />
              Convert excess to Loss of Pay
            </label>
          </div>
        )}
      </div>

      {/* Simulator */}
      <div className="bg-paper-1 border border-rule rounded p-5 space-y-4">
        <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">Simulator</h2>
        <p className="text-xs text-ink-2">Test this policy without saving.</p>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Current balance (days)" type="number" step="0.5" value={simBalance} onChange={e => setSimBalance(e.target.value)} />
          <Input label="Requested days" type="number" step="0.5" value={simDays} onChange={e => setSimDays(e.target.value)} />
        </div>
        <Button type="button" variant="ghost" onClick={simulate}>Run simulation</Button>
        {simResult && (
          <div className={`rounded p-4 text-sm border ${simResult.eligible ? 'bg-[#E8F3EF] border-signal text-signal' : 'bg-[#F9EDED] border-flag text-flag'}`}>
            <p className="font-medium">{simResult.eligible ? 'Eligible' : 'Not eligible'}</p>
            {simResult.shortfall > 0 && <p className="text-xs mt-1">Shortfall: {simResult.shortfall} day(s)</p>}
            {simResult.convert_to_lop && <p className="text-xs mt-1">Will convert to LOP</p>}
            {simResult.warnings.map((w, i) => <p key={i} className="text-xs mt-1">· {w}</p>)}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-flag">{error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" loading={loading}>
          {existing ? `Save as v${existing.version + 1}` : 'Create policy'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-8 h-4 rounded-full transition-colors duration-120 flex-shrink-0 ${checked ? 'bg-signal' : 'bg-rule'}`}
    >
      <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform duration-120 ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}
