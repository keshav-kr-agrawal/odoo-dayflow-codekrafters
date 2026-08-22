import { NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ApiContext {
  tenantId: string;
  employeeId: string;
  role: string;
}

export async function authenticateApiRequest(req: NextRequest): Promise<ApiContext | Response> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const meta = user.user_metadata as Record<string, string>;
  const tenantId = meta?.tenant_id;
  const employeeId = meta?.employee_id ?? '';
  const role = meta?.role ?? 'employee';

  if (!tenantId) {
    return new Response(JSON.stringify({ error: 'No tenant associated' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return { tenantId, employeeId: employeeId ?? '', role };
}

export function isApiError(v: ApiContext | Response): v is Response {
  return v instanceof Response;
}

export function jsonOk(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function jsonError(message: string, status = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
