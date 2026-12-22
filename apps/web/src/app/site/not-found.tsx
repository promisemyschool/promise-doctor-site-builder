export default function SiteNotFound() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
        background: '#f4faf8',
        color: '#0f172a',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 420 }}>
        <h1 style={{ margin: 0, fontSize: '1.75rem' }}>Website not found</h1>
        <p style={{ marginTop: '0.75rem', color: '#64748b' }}>
          This page does not exist, or this doctor site is not published yet.
        </p>
        <p style={{ marginTop: '1.25rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <a href="/" style={{ color: '#0f766e', fontWeight: 600 }}>
            Go to home page
          </a>
          <a href="https://doctorpages.site" style={{ color: '#0f766e' }}>
            Doctor Pages
          </a>
        </p>
      </div>
    </main>
  );
}
