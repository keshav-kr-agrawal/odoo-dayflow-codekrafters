import { notFound, redirect } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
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
  const claims = await getJwtClaims();
  if (claims.role !== 'hr_officer' && claims.role !== 'admin') redirect('/dashboard');

  const [policy] = await db.select().from(leavePolicies)
    .where(and(eq(leavePolicies.id, id), eq(leavePolicies.tenant_id, claims.tenant_id)))
    .limit(1);

  if (!policy) notFound();

  return (
    <>
      <MobileHeader title="Edit Policy" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">Edit Policy</h1>
        <PolicyForm tenantId={claims.tenant_id} existing={policy} />
      </div>
    </>
  );
}
