import { redirect } from 'next/navigation';
import { getJwtClaims } from '@/lib/auth';
import { MobileHeader } from '@/components/nav';
import { PolicyForm } from '../policy-form';

export default async function NewPolicyPage() {
  const claims = await getJwtClaims();
  if (claims.role !== 'hr_officer' && claims.role !== 'admin') redirect('/dashboard');

  return (
    <>
      <MobileHeader title="New Policy" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">New leave policy</h1>
        <PolicyForm tenantId={claims.tenant_id} />
      </div>
    </>
  );
}
