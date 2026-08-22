import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { employees } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { authenticateApiRequest, isApiError, jsonOk, jsonError } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;

  const { role } = auth;
  if (role !== 'hr_officer' && role !== 'admin') return jsonError('Forbidden', 403);

  const list = await db.select({
    id: employees.id,
    employee_code: employees.employee_code,
    email: employees.email,
    full_name: employees.full_name,
    status: employees.status,
    created_at: employees.created_at,
  }).from(employees).where(eq(employees.tenant_id, auth.tenantId));

  return jsonOk({ data: list, count: list.length });
}
