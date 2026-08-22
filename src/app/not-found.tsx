import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper-0 px-4">
      <div className="text-center">
        <p className="text-xs text-ink-2 uppercase tracking-wider mb-4">404</p>
        <h1 className="text-2xl font-medium text-ink mb-2">Page not found</h1>
        <p className="text-sm text-ink-2 mb-8">The page you're looking for doesn't exist or was moved.</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-signal text-white text-sm font-medium rounded hover:opacity-90 transition-opacity"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
