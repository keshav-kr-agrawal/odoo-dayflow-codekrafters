import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { leavePolicies } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { PolicyForm } from '../policy-form';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditPolicyPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';
  const [policy] = await db.select().from(leavePolicies)
    .where(and(eq(leavePolicies.id, id), eq(leavePolicies.tenant_id, tenantId)))
    .limit(1);

  if (!policy) notFound();

  return (
    <>
      <MobileHeader title="Edit Policy" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-1">Edit policy</h1>
        <p className="text-sm text-ink-2 mb-6">Saving creates version {policy.version + 1} and closes this one.</p>
        <PolicyForm tenantId={tenantId} existing={policy} />
      </div>
    </>
  );
}
