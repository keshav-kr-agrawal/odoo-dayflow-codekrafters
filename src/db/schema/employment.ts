import { date, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const employmentFacts = pgTable('employment_facts', {
  id:          uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:   uuid('tenant_id').notNull(),
  employee_id: uuid('employee_id').notNull(),
  // 'salary' | 'designation' | 'manager' | 'department'
  fact_type:   text('fact_type').notNull(),
  value:       jsonb('value').notNull(),
  valid_from:  date('valid_from', { mode: 'string' }).notNull(),
  valid_to:    date('valid_to', { mode: 'string' }),     // null = currently active
  recorded_at: timestamp('recorded_at', { withTimezone: true, mode: 'string' }).default(sql`now()`),
  recorded_by: uuid('recorded_by'),
});

export type EmploymentFact = typeof employmentFacts.$inferSelect;
export type NewEmploymentFact = typeof employmentFacts.$inferInsert;
