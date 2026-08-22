// Spike-only table — removed when Phase 1 ledger schema is in place
import { pgTable, serial, text } from 'drizzle-orm/pg-core';

export const hello = pgTable('hello', {
  id: serial('id').primaryKey(),
  msg: text('msg'),
});
