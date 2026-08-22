import { integer, pgTable, text, timestamp, uuid, date } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';
import { employees } from './employees';

export const attendanceDays = pgTable('attendance_days', {
  id:           uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:    uuid('tenant_id').notNull().references(() => tenants.id),
  employee_id:  uuid('employee_id').notNull().references(() => employees.id),
  work_date:    date('work_date', { mode: 'string' }).notNull(),
  check_in:     timestamp('check_in', { withTimezone: true, mode: 'string' }),
  check_out:    timestamp('check_out', { withTimezone: true, mode: 'string' }),
  minutes_worked: integer('minutes_worked'),
  status:       text('status').notNull().default('present'), // present|absent|half_day|holiday|weekend|wfh|on_leave
  source:       text('source').notNull().default('self'),    // self|regularised|imported|system
  regularised_by: uuid('regularised_by').references(() => employees.id),
  regularised_at: timestamp('regularised_at', { withTimezone: true, mode: 'string' }),
  notes:        text('notes'),
  created_at:   timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  updated_at:   timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export type AttendanceDay = typeof attendanceDays.$inferSelect;
export type NewAttendanceDay = typeof attendanceDays.$inferInsert;
