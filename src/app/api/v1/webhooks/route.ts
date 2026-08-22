import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { jobOutbox } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { authenticateApiRequest, isApiError, jsonOk, jsonError } from '@/lib/api-auth';
import { z } from 'zod';

const CreateWebhookSchema = z.object({
  url:    z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().min(16).optional(),
});

// Webhooks are implemented via the outbox: the drain route delivers them.
// This endpoint registers a webhook config stored in the outbox as a recurring job type.

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;
  if (auth.role !== 'hr_officer' && auth.role !== 'admin') return jsonError('Forbidden', 403);

  let body: unknown;
  try { body = await req.json(); }
  catch { return jsonError('Invalid JSON', 400); }

  const parsed = CreateWebhookSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message, 422);

  // Store webhook registration in outbox for processing
  const [job] = await db.insert(jobOutbox).values({
    job_type: 'webhook.register',
    payload: {
      tenant_id: auth.tenantId,
      url: parsed.data.url,
      events: parsed.data.events,
      secret: parsed.data.secret,
    },
  }).returning();

  if (!job) return jsonError('Failed to register webhook', 500);
  return jsonOk({ message: 'Webhook registration queued', job_id: String(job.id) }, 201);
}

export async function GET(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;
  if (auth.role !== 'hr_officer' && auth.role !== 'admin') return jsonError('Forbidden', 403);

  // Return queued webhook jobs for this tenant
  const jobs = await db.select().from(jobOutbox)
    .where(and(eq(jobOutbox.job_type, 'webhook.register'), eq(jobOutbox.status, 'pending')));

  return jsonOk({ data: jobs.filter(j => (j.payload as Record<string, unknown>)?.['tenant_id'] === auth.tenantId) });
}
