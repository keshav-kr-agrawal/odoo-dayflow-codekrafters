export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--paper-0)',
        padding: 24,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'var(--paper-1)',
          border: '1px solid var(--rule)',
          borderRadius: 4,
          padding: 32,
        }}
      >
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 500, margin: 0, color: 'var(--ink)' }}>
            Dayflow
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)', margin: '4px 0 0' }}>
            Every workday, perfectly aligned.
          </p>
        </div>
        {children}
      </div>
    </main>
  );
}
