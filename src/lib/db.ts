import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/db/schema';

// REQUIRED: transaction-mode pooler (Supavisor) does not support prepared statements.
// Omit prepare:false and every query works locally, then fails silently after deploy.
const client = postgres(process.env.DATABASE_URL!, { prepare: false });

export const db = drizzle({ client, schema });
export type Db = typeof db;
