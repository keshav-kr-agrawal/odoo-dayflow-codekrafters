'use client';

import { useState } from 'react';
import { Button, Input, SelectField } from '@/components/ui';
import { addEmploymentFact } from './actions';

const FACT_TYPES = [
  { value: 'designation', label: 'Designation' },
  { value: 'department',  label: 'Department' },
  { value: 'salary',      label: 'Salary' },
  { value: 'manager',     label: 'Manager' },
];

interface Props {
  employeeId: string;
  tenantId: string;
}

export function FactEditor({ employeeId, tenantId }: Props) {
  const [factType, setFactType] = useState('designation');
  const [value, setValue] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!value.trim()) { setError('Value is required.'); return; }

    setLoading(true);
    try {
      let parsed: Record<string, string>;
      if (factType === 'salary') {
        const n = Number(value.replace(/[^\d.]/g, ''));
        if (isNaN(n) || n <= 0) { setError('Enter a valid salary amount.'); setLoading(false); return; }
        parsed = { amount: String(n), currency: 'INR' };
      } else if (factType === 'designation') {
        parsed = { title: value.trim() };
      } else if (factType === 'department') {
        parsed = { name: value.trim() };
      } else {
        parsed = { name: value.trim() };
      }

      await addEmploymentFact({ employeeId, tenantId, factType, value: parsed, effectiveFrom });
      setSuccess(`${FACT_TYPES.find(f => f.value === factType)?.label} updated from ${effectiveFrom}.`);
      setValue('');
    } catch {
      setError('Failed to save. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const placeholder = factType === 'salary' ? 'e.g. 75000' : factType === 'designation' ? 'e.g. Senior Engineer' : factType === 'department' ? 'e.g. Engineering' : 'e.g. Jane Smith';

  return (
    <form onSubmit={handleSubmit} className="bg-paper-1 border border-rule rounded p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SelectField
          label="Fact type"
          value={factType}
          onChange={e => { setFactType(e.target.value); setValue(''); setError(''); setSuccess(''); }}
          options={FACT_TYPES}
        />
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

      <Input
        label={FACT_TYPES.find(f => f.value === factType)?.label ?? 'Value'}
        placeholder={placeholder}
        value={value}
        onChange={e => setValue(e.target.value)}
        error={error}
      />

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" loading={loading}>Save fact</Button>
        {success && <p className="text-xs text-signal">{success}</p>}
      </div>

      <p className="text-xs text-ink-2">
        This closes the current record and opens a new one from {effectiveFrom}. History is never rewritten.
      </p>
    </form>
  );
}
