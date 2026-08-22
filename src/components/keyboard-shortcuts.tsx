'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const SHORTCUTS: Record<string, string> = {
  'g d': '/dashboard',
  'g r': '/requests',
  'g a': '/attendance',
  'g p': '/payslips',
  'g t': '/team',
  'g v': '/approvals',
  'g n': '/requests/new',
};

export function KeyboardShortcuts() {
  const router = useRouter();
  const [sequence, setSequence] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function onKeyDown(e: KeyboardEvent) {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?') {
        setShowHelp(h => !h);
        return;
      }

      if (e.key === 'Escape') {
        setShowHelp(false);
        setSequence('');
        return;
      }

      const next = sequence ? `${sequence} ${e.key}` : e.key;
      setSequence(next);

      clearTimeout(timer);
      timer = setTimeout(() => setSequence(''), 1000);

      if (SHORTCUTS[next]) {
        router.push(SHORTCUTS[next]!);
        setSequence('');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); clearTimeout(timer); };
  }, [sequence, router]);

  if (!showHelp) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 backdrop-blur-sm" onClick={() => setShowHelp(false)}>
      <div className="bg-paper-1 border border-rule rounded p-6 max-w-sm w-full mx-4 shadow-lg" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-medium text-ink">Keyboard shortcuts</h2>
          <button onClick={() => setShowHelp(false)} className="text-ink-2 hover:text-ink">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
        <div className="space-y-2">
          {Object.entries(SHORTCUTS).map(([key, path]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-sm text-ink-2">{path.replace('/', '').replace('/new', ' → new') || 'dashboard'}</span>
              <kbd className="text-xs mono bg-paper-0 border border-rule px-2 py-0.5 rounded">{key}</kbd>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-rule pt-2 mt-2">
            <span className="text-sm text-ink-2">Toggle this help</span>
            <kbd className="text-xs mono bg-paper-0 border border-rule px-2 py-0.5 rounded">?</kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
