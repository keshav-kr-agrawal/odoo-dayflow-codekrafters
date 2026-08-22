import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { employees } from './employees';

export const employeeRoles = pgTable('employee_roles', {
  id:          uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  employee_id: uuid('employee_id').notNull().references(() => employees.id),
  // 'employee' | 'manager' | 'hr_officer' | 'admin'
  role:        text('role').notNull(),
  granted_at:  timestamp('granted_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  granted_by:  uuid('granted_by'),
  revoked_at:  timestamp('revoked_at', { withTimezone: true, mode: 'string' }),
  revoked_by:  uuid('revoked_by'),
});

export type EmployeeRole = typeof employeeRoles.$inferSelect;
