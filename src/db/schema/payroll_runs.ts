import { integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { numeric } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';
import { employees } from './employees';

export const payrollRuns = pgTable('payroll_runs', {
  id:           uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:    uuid('tenant_id').notNull().references(() => tenants.id),
  period_year:  integer('period_year').notNull(),
  period_month: integer('period_month').notNull(),      // 1–12
  status:       text('status').notNull().default('draft'), // draft|locked|processing|done|failed
  initiated_by: uuid('initiated_by').references(() => employees.id),
  locked_at:    timestamp('locked_at', { withTimezone: true, mode: 'string' }),
  processed_at: timestamp('processed_at', { withTimezone: true, mode: 'string' }),
  summary:      jsonb('summary'),                      // { headcount, total_gross, total_net, lop_days }
  error:        text('error'),
  created_at:   timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  updated_at:   timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export const payslips = pgTable('payslips', {
  id:              uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:       uuid('tenant_id').notNull().references(() => tenants.id),
  run_id:          uuid('run_id').notNull().references(() => payrollRuns.id),
  employee_id:     uuid('employee_id').notNull().references(() => employees.id),
  period_year:     integer('period_year').notNull(),
  period_month:    integer('period_month').notNull(),
  gross:           numeric('gross', { precision: 14, scale: 2 }).notNull(),
  deductions:      numeric('deductions', { precision: 14, scale: 2 }).notNull().default('0'),
  net:             numeric('net', { precision: 14, scale: 2 }).notNull(),
  lop_days:        integer('lop_days').notNull().default(0),
  working_days:    integer('working_days').notNull(),
  paid_days:       integer('paid_days').notNull(),
  breakdown:       jsonb('breakdown').notNull().default({}), // { earnings: [], deductions: [] }
  frozen_at:       timestamp('frozen_at', { withTimezone: true, mode: 'string' }),
  storage_path:    text('storage_path'),               // Supabase Storage object path for PDF
  created_at:      timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export type PayrollRun = typeof payrollRuns.$inferSelect;
export type NewPayrollRun = typeof payrollRuns.$inferInsert;
export type Payslip = typeof payslips.$inferSelect;
export type NewPayslip = typeof payslips.$inferInsert;
