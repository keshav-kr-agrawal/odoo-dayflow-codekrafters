import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { leaveRequests, employees } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { authenticateApiRequest, isApiError, jsonOk, jsonError } from '@/lib/api-auth';
import { z } from 'zod';

const CreateSchema = z.object({
  account:    z.string().min(1),
  from_date:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to_date:    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days:       z.number().positive(),
  half_day:   z.enum(['first', 'second']).optional(),
  reason:     z.string().optional(),
  policy_id:  z.string().uuid().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;

  const isAdmin = auth.role === 'hr_officer' || auth.role === 'admin';

  const [emp] = await db.select().from(employees)
    .where(and(eq(employees.id, auth.employeeId), eq(employees.tenant_id, auth.tenantId))).limit(1);
  if (!emp) return jsonError('Employee not found', 404);

  const list = isAdmin
    ? await db.select().from(leaveRequests).where(eq(leaveRequests.tenant_id, auth.tenantId))
    : await db.select().from(leaveRequests).where(and(eq(leaveRequests.employee_id, emp.id), eq(leaveRequests.tenant_id, auth.tenantId)));

  return jsonOk({ data: list, count: list.length });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); }
  catch { return jsonError('Invalid JSON', 400); }

  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message, 422);

  const [emp] = await db.select().from(employees)
    .where(and(eq(employees.id, auth.employeeId), eq(employees.tenant_id, auth.tenantId))).limit(1);
  if (!emp) return jsonError('Employee not found', 404);

  const [inserted] = await db.insert(leaveRequests).values({
    tenant_id: auth.tenantId,
    employee_id: emp.id,
    account: parsed.data.account,
    policy_id: parsed.data.policy_id,
    from_date: parsed.data.from_date,
    to_date: parsed.data.to_date,
    days: parsed.data.days,
    half_day: parsed.data.half_day ?? null,
    reason: parsed.data.reason ?? null,
    status: 'pending',
    verdict: null,
  }).returning();

  return jsonOk({ data: inserted }, 201);
}
