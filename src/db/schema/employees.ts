import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';

export const employees = pgTable('employees', {
  id:                  uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:           uuid('tenant_id').notNull().references(() => tenants.id),
  user_id:             uuid('user_id').notNull().unique(), // Supabase Auth user id
  employee_code:       text('employee_code').notNull(),
  email:               text('email').notNull(),
  full_name:           text('full_name').notNull(),
  status:              text('status').notNull().default('active'), // active | inactive | terminated
  // Bumped whenever role/permissions change; stale JWT claims are rejected on comparison
  permissions_version: integer('permissions_version').notNull().default(1),
  created_at:          timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;
