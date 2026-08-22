import { MobileHeader } from '@/components/nav';

interface Props {
  title: string;
  phase: string;
  description: string;
}

export function ComingSoon({ title, phase, description }: Props) {
  return (
    <>
      <MobileHeader title={title} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-medium text-ink">{title}</h1>
        </div>
        <div className="bg-paper-1 border border-rule rounded p-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-paper-0 border border-rule rounded text-xs text-ink-2 mb-4">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M6 1v4l2.5 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
              <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.25"/>
            </svg>
            {phase}
          </div>
          <p className="text-base font-medium text-ink mb-2">{title}</p>
          <p className="text-sm text-ink-2 max-w-sm mx-auto">{description}</p>
        </div>
      </div>
    </>
  );
}
