import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/sign-in');

  return (
    <main style={{ padding: 32 }}>
      <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 500, color: 'var(--ink)', margin: '0 0 8px' }}>
        Dashboard
      </h1>
      <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)' }}>
        Signed in as <strong>{user.email}</strong>
      </p>
      <hr style={{ margin: '24px 0' }} />
      <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)' }}>
        Phase 3 (People) coming next.
      </p>
    </main>
  );
}
