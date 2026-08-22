'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { leavePolicies } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PolicyRules } from '@/lib/policy';

interface SavePolicyInput {
  tenantId: string;
  existingId?: string;
  account: string;
  name: string;
  effectiveFrom: string;
  rules: PolicyRules;
  currentVersion: number;
}

export async function savePolicy(input: SavePolicyInput) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') throw new Error('Unauthorized');

  const tenantId = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (tenantId !== input.tenantId) throw new Error('Unauthorized');

  const newVersion = input.currentVersion + 1;

  if (input.existingId) {
    // Close the existing version
    await db.update(leavePolicies)
      .set({ effective_to: input.effectiveFrom })
      .where(and(eq(leavePolicies.id, input.existingId), eq(leavePolicies.tenant_id, tenantId)));
  }

  // Insert new version
  await db.insert(leavePolicies).values({
    tenant_id: tenantId,
    account: input.account,
    name: input.name,
    version: newVersion,
    effective_from: input.effectiveFrom,
    rules: input.rules,
    created_by: user.id,
    supersedes: input.existingId ?? null,
  });

  revalidatePath('/policies');
}
