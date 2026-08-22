import { eq } from 'drizzle-orm';
import { db } from './db';
import { employees } from '@/db/schema';
import { createSupabaseServerClient } from './supabase/server';

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export interface JwtClaims {
  sub: string;
  tenant_id: string;
  employee_id: string;
  role: string;
  permissions_version: number;
}

export async function getJwtClaims(): Promise<JwtClaims> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    throw new UnauthorizedError('Not authenticated');
  }

  const claims = user.user_metadata as Partial<JwtClaims>;

  if (!claims.tenant_id || !claims.employee_id) {
    throw new UnauthorizedError('Missing JWT claims — sign in again');
  }

  return {
    sub: user.id,
    tenant_id: claims.tenant_id,
    employee_id: claims.employee_id,
    role: claims.role ?? 'employee',
    permissions_version: claims.permissions_version ?? 1,
  };
}

/**
 * Verifies the caller's JWT claims are still valid against the live DB row.
 * Must be called before any approval, payroll, or salary-visibility action.
 * JWT role claims are used for reads/scoping only — writes re-check here.
 */
export async function assertPermission(
  requiredRole: 'employee' | 'manager' | 'hr_officer' | 'admin',
): Promise<JwtClaims> {
  const claims = await getJwtClaims();

  const [liveEmployee] = await db
    .select({ permissions_version: employees.permissions_version, status: employees.status })
    .from(employees)
    .where(eq(employees.id, claims.employee_id))
    .limit(1);

  if (!liveEmployee) {
    throw new UnauthorizedError('Employee record not found');
  }

  if (liveEmployee.status !== 'active') {
    throw new UnauthorizedError('Account is inactive');
  }

  if (liveEmployee.permissions_version !== claims.permissions_version) {
    throw new UnauthorizedError('Session outdated — please sign in again');
  }

  const roleHierarchy: Record<string, number> = {
    employee: 0,
    manager: 1,
    hr_officer: 2,
    admin: 3,
  };

  const callerLevel = roleHierarchy[claims.role] ?? 0;
  const requiredLevel = roleHierarchy[requiredRole] ?? 0;

  if (callerLevel < requiredLevel) {
    throw new UnauthorizedError(`Requires ${requiredRole} role`);
  }

  return claims;
}
