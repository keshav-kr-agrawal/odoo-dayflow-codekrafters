import { date, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';
import { employees } from './employees';
import { leavePolicies } from './leave_policies';

export const leaveRequests = pgTable('leave_requests', {
  id:           uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:    uuid('tenant_id').notNull().references(() => tenants.id),
  employee_id:  uuid('employee_id').notNull().references(() => employees.id),
  account:      text('account').notNull(),             // 'leave:casual' | 'leave:sick' | etc.
  policy_id:    uuid('policy_id').references(() => leavePolicies.id),
  from_date:    date('from_date', { mode: 'string' }).notNull(),
  to_date:      date('to_date', { mode: 'string' }).notNull(),
  days:         integer('days').notNull(),
  half_day:     text('half_day'),                      // 'first' | 'second' | null
  reason:       text('reason'),
  status:       text('status').notNull().default('draft'), // draft|pending|approved|rejected|cancelled|withdrawn
  verdict:      jsonb('verdict'),                      // { eligible, balance, shortfall, warnings[] }
  approver_id:  uuid('approver_id').references(() => employees.id),
  approved_at:  timestamp('approved_at', { withTimezone: true, mode: 'string' }),
  rejected_at:  timestamp('rejected_at', { withTimezone: true, mode: 'string' }),
  rejection_note: text('rejection_note'),
  ledger_entry_id: text('ledger_entry_id'),            // bigint as text ref to ledger_entries.id
  created_at:   timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  updated_at:   timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export type LeaveRequest = typeof leaveRequests.$inferSelect;
export type NewLeaveRequest = typeof leaveRequests.$inferInsert;
