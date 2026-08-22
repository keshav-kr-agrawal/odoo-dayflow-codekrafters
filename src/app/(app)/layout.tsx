import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Sidebar, BottomNav } from '@/components/nav';
import { KeyboardShortcuts } from '@/components/keyboard-shortcuts';
import { ToastProvider } from '@/components/toast';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/sign-in');

  const role = (user.user_metadata as Record<string, string>)?.role ?? 'employee';

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-paper-0">
        <Sidebar userEmail={user.email} role={role} />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Content area */}
          <main className="flex-1 overflow-auto pb-20 lg:pb-0">
            {children}
          </main>
        </div>

        {/* Mobile bottom navigation */}
        <BottomNav />

        <KeyboardShortcuts />
      </div>
    </ToastProvider>
  );
}
