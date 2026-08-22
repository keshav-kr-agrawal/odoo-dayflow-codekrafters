import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MobileHeader } from '@/components/nav';
import { PolicyForm } from '../policy-form';

export default async function NewPolicyPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.user_metadata as Record<string, string>)?.role ?? 'employee';
  if (role !== 'hr_officer' && role !== 'admin') redirect('/dashboard');

  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  return (
    <>
      <MobileHeader title="New Policy" />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">New leave policy</h1>
        <PolicyForm tenantId={tenantId} />
      </div>
    </>
  );
}
