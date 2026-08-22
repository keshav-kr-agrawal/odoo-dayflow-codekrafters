import { date, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';

export const leavePolicies = pgTable('leave_policies', {
  id:             uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:      uuid('tenant_id').notNull().references(() => tenants.id),
  account:        text('account').notNull(),          // 'leave:casual' | 'leave:sick' | etc.
  name:           text('name').notNull(),
  version:        integer('version').notNull().default(1),
  effective_from: date('effective_from', { mode: 'string' }).notNull(),
  effective_to:   date('effective_to', { mode: 'string' }),  // null = current
  rules:          jsonb('rules').notNull(),            // accrual, carry_forward, constraints, negative_balance
  created_at:     timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  created_by:     uuid('created_by'),
  supersedes:     uuid('supersedes'),                 // points to previous version
});

export type LeavePolicy = typeof leavePolicies.$inferSelect;
export type NewLeavePolicy = typeof leavePolicies.$inferInsert;
