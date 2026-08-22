import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenants';
import { employees } from './employees';

export const documents = pgTable('documents', {
  id:           uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tenant_id:    uuid('tenant_id').notNull().references(() => tenants.id),
  employee_id:  uuid('employee_id').notNull().references(() => employees.id),
  doc_type:     text('doc_type').notNull(),             // 'offer_letter'|'payslip'|'id_proof'|'contract'|'other'
  label:        text('label').notNull(),
  storage_path: text('storage_path').notNull(),         // Supabase Storage bucket/path
  mime_type:    text('mime_type'),
  uploaded_by:  uuid('uploaded_by').references(() => employees.id),
  created_at:   timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
});

export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
