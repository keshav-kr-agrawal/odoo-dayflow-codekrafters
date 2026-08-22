import { bigint, date, numeric, pgTable, primaryKey, uuid, text } from 'drizzle-orm/pg-core';

export const balanceProjections = pgTable('balance_projections', {
  tenant_id:     uuid('tenant_id').notNull(),
  subject_id:    uuid('subject_id').notNull(),
  account:       text('account').notNull(),
  as_of:         date('as_of').notNull(),
  balance:       numeric('balance', { precision: 10, scale: 2 }).notNull(),
  last_entry_id: bigint('last_entry_id', { mode: 'bigint' }).notNull(),
}, (t) => [
  primaryKey({ columns: [t.tenant_id, t.subject_id, t.account, t.as_of] }),
]);

export type BalanceProjection = typeof balanceProjections.$inferSelect;
