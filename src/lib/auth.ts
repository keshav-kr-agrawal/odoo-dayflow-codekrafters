import { eq, and, isNull } from 'drizzle-orm';
import { db } from './db';
import { employees, tenants, employeeRoles } from '@/db/schema';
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

  // 1. Find employee row linked to this Supabase user_id
  let [emp] = await db
    .select()
    .from(employees)
    .where(eq(employees.user_id, user.id))
    .limit(1);

  // 2. Auto-provision tenant & employee row if user is newly registered
  if (!emp) {
    let [tenant] = await db.select().from(tenants).limit(1);
    if (!tenant) {
      const [newTenant] = await db
        .insert(tenants)
        .values({ name: 'Dayflow Workspace', plan: 'starter' })
        .returning();
      tenant = newTenant;
    }
    if (!tenant) {
      throw new UnauthorizedError('Failed to initialize tenant');
    }

    const metadata = (user.user_metadata || {}) as Record<string, string>;
    const fullName = metadata.full_name || user.email?.split('@')[0] || 'Employee';
    const employeeCode = metadata.employee_code || `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
    const role = (metadata.role as 'employee' | 'hr_officer' | 'manager' | 'admin') || 'employee';

    const [newEmp] = await db
      .insert(employees)
      .values({
        tenant_id: tenant.id,
        user_id: user.id,
        employee_code: employeeCode,
        email: user.email || '',
        full_name: fullName,
        status: 'active',
        permissions_version: 1,
      })
      .returning();
    emp = newEmp;

    if (!emp) {
      throw new UnauthorizedError('Failed to initialize employee');
    }

    await db.insert(employeeRoles).values({
      employee_id: emp.id,
      role: role,
    });
  }

  // 3. Find active role
  const [activeRoleRow] = await db
    .select({ role: employeeRoles.role })
    .from(employeeRoles)
    .where(and(eq(employeeRoles.employee_id, emp.id), isNull(employeeRoles.revoked_at)))
    .limit(1);

  const role = activeRoleRow?.role || (user.user_metadata?.role as string) || 'employee';

  const claims: JwtClaims = {
    sub: user.id,
    tenant_id: emp.tenant_id,
    employee_id: emp.id,
    role: role,
    permissions_version: emp.permissions_version,
  };

  // Sync user_metadata if claims are missing
  if (
    user.user_metadata?.tenant_id !== claims.tenant_id ||
    user.user_metadata?.employee_id !== claims.employee_id
  ) {
    await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        tenant_id: claims.tenant_id,
        employee_id: claims.employee_id,
        role: claims.role,
        permissions_version: claims.permissions_version,
      },
    });
  }

  return claims;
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
