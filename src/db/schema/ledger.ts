import { bigint, bigserial, date, index, jsonb, numeric, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const ledgerEntries = pgTable('ledger_entries', {
  id:           bigserial('id', { mode: 'bigint' }).primaryKey(),
  tenant_id:    uuid('tenant_id').notNull(),
  subject_id:   uuid('subject_id').notNull(),
  // 'leave:casual' | 'leave:sick' | 'leave:earned' | 'time:worked_minutes' etc.
  account:      text('account').notNull(),
  // 'accrual.granted' | 'leave.approved' | 'leave.cancelled' | 'policy.migrated' etc.
  event_type:   text('event_type').notNull(),
  delta:        numeric('delta', { precision: 10, scale: 2 }).notNull(),
  effective_on: date('effective_on', { mode: 'string' }).notNull(),
  recorded_at:  timestamp('recorded_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  actor_id:     uuid('actor_id'),
  reason:       text('reason'),
  // self-referential: correction entries point to the entry they correct
  caused_by:    bigint('caused_by', { mode: 'bigint' }),
  policy_id:    uuid('policy_id'),
  ref_type:     text('ref_type'),
  ref_id:       uuid('ref_id'),
  metadata:     jsonb('metadata').notNull().default(sql`'{}'::jsonb`),
}, (t) => [
  index('ledger_entries_lookup_idx').on(t.tenant_id, t.subject_id, t.account, t.effective_on),
]);

export type LedgerEntry = typeof ledgerEntries.$inferSelect;
export type NewLedgerEntry = typeof ledgerEntries.$inferInsert;
