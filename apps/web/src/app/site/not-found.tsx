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
          This doctor site is unpublished or the hostname is not connected yet.
        </p>
      </div>
    </main>
  );
}
