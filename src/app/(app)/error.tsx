'use client';

import { useEffect } from 'react';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper-0 px-4">
      <div className="max-w-sm w-full text-center">
        <div className="bg-paper-1 border border-rule rounded p-8">
          <div className="w-12 h-12 rounded-full bg-[#F9EDED] border border-flag flex items-center justify-center mx-auto mb-4">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-flag" aria-hidden>
              <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M10 6v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="10" cy="14" r="1" fill="currentColor"/>
            </svg>
          </div>
          <h1 className="text-base font-medium text-ink mb-2">Something went wrong</h1>
          <p className="text-sm text-ink-2 mb-6">
            {error.message ?? 'An unexpected error occurred. Our team has been notified.'}
          </p>
          {error.digest && (
            <p className="text-xs text-ink-2 mono mb-4">Ref: {error.digest}</p>
          )}
          <button
            onClick={reset}
            className="w-full px-4 py-2 bg-signal text-white text-sm font-medium rounded hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
