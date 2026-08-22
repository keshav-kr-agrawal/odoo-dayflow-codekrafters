import { bigserial, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const jobOutbox = pgTable('job_outbox', {
  id:            bigserial('id', { mode: 'bigint' }).primaryKey(),
  job_type:      text('job_type').notNull(),
  payload:       jsonb('payload').notNull().default(sql`'{}'::jsonb`),
  status:        text('status').notNull().default('pending'), // pending | done | dead
  attempts:      integer('attempts').notNull().default(0),
  last_error:    text('last_error'),
  process_after: timestamp('process_after', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  created_at:    timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().default(sql`now()`),
  done_at:       timestamp('done_at', { withTimezone: true, mode: 'string' }),
});

export type JobOutbox = typeof jobOutbox.$inferSelect;
export type NewJobOutbox = typeof jobOutbox.$inferInsert;
