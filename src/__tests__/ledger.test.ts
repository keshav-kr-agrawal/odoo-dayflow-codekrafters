import { describe, test, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { load as yamlLoad } from 'js-yaml';
import fc from 'fast-check';
import { foldLedger } from '../lib/ledger';
import type { LedgerEntry } from '../lib/ledger';

// ── Load golden fixtures ─────────────────────────────────────────────────

interface Fixture {
  name: string;
  events: Array<{
    account: string;
    event_type: string;
    delta: string;
    effective_on: string;
  }>;
  expected: Record<string, string>;
}

const { fixtures } = yamlLoad(
  readFileSync(join(__dirname, 'ledger.fixtures.yaml'), 'utf8')
) as { fixtures: Fixture[] };

function makeEntry(e: Fixture['events'][number], i: number): LedgerEntry {
  return {
    id: BigInt(i + 1),
    tenant_id: 'aaaaaaaa-0000-0000-0000-000000000001',
    subject_id: 'bbbbbbbb-0000-0000-0000-000000000001',
    account: e.account,
    event_type: e.event_type,
    delta: e.delta,
    effective_on: e.effective_on,
    recorded_at: new Date().toISOString().replace('T', ' ').replace('Z', '+00'),
    actor_id: null,
    reason: null,
    caused_by: null,
    policy_id: null,
    ref_type: null,
    ref_id: null,
    metadata: {},
  };
}

// ── Golden fixture tests ─────────────────────────────────────────────────

describe('foldLedger — golden fixtures', () => {
  for (const fixture of fixtures) {
    test(fixture.name, () => {
      const entries = fixture.events.map(makeEntry);
      const result = foldLedger(entries);
      expect(result).toEqual(fixture.expected);
    });
  }
});

// ── Property: fold is deterministic regardless of insertion order ─────────

test('property: fold produces the same result for any ordering of same-day entries', () => {
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          delta: fc.integer({ min: -500, max: 500 }).map(n => (n / 100).toFixed(2)),
          account: fc.constantFrom('leave:casual', 'leave:sick'),
        }),
        { minLength: 1, maxLength: 20 }
      ),
      (rawEntries) => {
        const entries: LedgerEntry[] = rawEntries.map((e, i) => ({
          id: BigInt(i + 1),
          tenant_id: 'aaaaaaaa-0000-0000-0000-000000000001',
          subject_id: 'bbbbbbbb-0000-0000-0000-000000000001',
          account: e.account,
          event_type: 'accrual.granted',
          delta: e.delta,
          effective_on: '2026-01-31',
          recorded_at: new Date().toISOString().replace('T', ' ').replace('Z', '+00'),
          actor_id: null,
          reason: null,
          caused_by: null,
          policy_id: null,
          ref_type: null,
          ref_id: null,
          metadata: {},
        }));

        const result1 = foldLedger(entries);
        const result2 = foldLedger([...entries].reverse());

        // Sum should be the same regardless of order
        for (const account of Object.keys(result1)) {
          expect(result1[account]).toBe(result2[account]);
        }
      }
    )
  );
});

// ── Property: zero entries produces empty map ────────────────────────────

test('foldLedger([]) returns empty object', () => {
  expect(foldLedger([])).toEqual({});
});

// ── Property: single credit entry ────────────────────────────────────────

test('foldLedger with single positive entry', () => {
  const entries = [makeEntry({ account: 'leave:casual', event_type: 'accrual.granted', delta: '5.00', effective_on: '2026-01-31' }, 0)];
  expect(foldLedger(entries)).toEqual({ 'leave:casual': '5.00' });
});

// ── Property: credits and debits cancel ──────────────────────────────────

test('equal credit and debit yields zero', () => {
  const entries = [
    makeEntry({ account: 'leave:casual', event_type: 'accrual.granted', delta: '3.00', effective_on: '2026-01-31' }, 0),
    makeEntry({ account: 'leave:casual', event_type: 'leave.approved',  delta: '-3.00', effective_on: '2026-02-01' }, 1),
  ];
  expect(foldLedger(entries)).toEqual({ 'leave:casual': '0.00' });
});
