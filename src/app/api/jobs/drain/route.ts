import { NextRequest, NextResponse } from 'next/server';
import { and, eq, lte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { jobOutbox } from '@/db/schema';

const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 10;

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-jobs-secret');
  if (!secret || secret !== process.env.JOBS_DRAIN_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const results = { processed: 0, dead: 0, errors: [] as string[] };

  // Claim a batch with FOR UPDATE SKIP LOCKED — safe through transaction-mode pooler
  const jobs = await db
    .select()
    .from(jobOutbox)
    .where(
      and(
        eq(jobOutbox.status, 'pending'),
        lte(jobOutbox.process_after, sql`now()`)
      )
    )
    .limit(BATCH_SIZE)
    .for('update', { skipLocked: true });

  for (const job of jobs) {
    try {
      await processJob(job.job_type, job.payload as Record<string, unknown>);

      await db
        .update(jobOutbox)
        .set({ status: 'done', done_at: sql`now()` })
        .where(eq(jobOutbox.id, job.id));

      results.processed++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const nextAttempts = job.attempts + 1;
      const isDead = nextAttempts >= MAX_ATTEMPTS;

      // Exponential backoff: 1m, 2m, 4m, 8m
      const backoffMinutes = Math.pow(2, job.attempts);
      const processAfter = sql`now() + ${`${backoffMinutes} minutes`}::interval`;

      await db
        .update(jobOutbox)
        .set({
          status: isDead ? 'dead' : 'pending',
          attempts: nextAttempts,
          last_error: message,
          process_after: isDead ? undefined : processAfter,
        })
        .where(eq(jobOutbox.id, job.id));

      if (isDead) results.dead++;
      results.errors.push(`job ${job.id}: ${message}`);
    }
  }

  return NextResponse.json(results);
}

async function processJob(jobType: string, payload: Record<string, unknown>) {
  switch (jobType) {
    case 'ledger.reconcile':
      // Phase 1: trigger reconciliation for a subject
      // TODO: import and call reconcile() here
      break;
    default:
      throw new Error(`Unknown job type: ${jobType}`);
  }
}
