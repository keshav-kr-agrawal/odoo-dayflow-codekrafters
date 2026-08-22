'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { employmentFacts } from '@/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface AddFactInput {
  employeeId: string;
  tenantId: string;
  factType: string;
  value: Record<string, string>;
  effectiveFrom: string;
}

export async function addEmploymentFact(input: AddFactInput) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') throw new Error('Unauthorized');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (tenantId !== input.tenantId) throw new Error('Unauthorized');

  // Close the current active fact of same type
  await db.update(employmentFacts)
    .set({ valid_to: input.effectiveFrom })
    .where(
      and(
        eq(employmentFacts.employee_id, input.employeeId),
        eq(employmentFacts.tenant_id, input.tenantId),
        eq(employmentFacts.fact_type, input.factType),
        isNull(employmentFacts.valid_to),
      )
    );

  // Insert new fact
  await db.insert(employmentFacts).values({
    tenant_id: input.tenantId,
    employee_id: input.employeeId,
    fact_type: input.factType,
    value: input.value,
    valid_from: input.effectiveFrom,
    recorded_by: user.id,
  });

  revalidatePath(`/team/${input.employeeId}`);
}
