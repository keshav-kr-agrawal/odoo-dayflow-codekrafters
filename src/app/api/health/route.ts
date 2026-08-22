import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

export async function GET(_req: NextRequest) {
  const start = Date.now();
  let dbOk = false;
  let dbLatencyMs = 0;

  try {
    await db.execute(sql`SELECT 1`);
    dbOk = true;
    dbLatencyMs = Date.now() - start;
  } catch { /* dbOk stays false */ }

  const status = dbOk ? 200 : 503;

  return new Response(JSON.stringify({
    status: dbOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks: {
      database: { ok: dbOk, latency_ms: dbLatencyMs },
    },
    version: process.env['npm_package_version'] ?? 'unknown',
  }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
