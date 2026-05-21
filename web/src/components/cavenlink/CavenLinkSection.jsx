/**
 * CavenLinkSection — generic glass card listing a participant's CavenLink items
 * (phrases / routines / goals / communications). Empty state is gentle, not alarming.
 */
export default function CavenLinkSection({ icon: Icon, title, count, children, empty }) {
  return (
    <section
      style={{
        borderRadius: 18,
        background: 'rgba(28,28,30,0.55)',
        backdropFilter: 'saturate(180%) blur(28px)',
        WebkitBackdropFilter: 'saturate(180%) blur(28px)',
        border: '0.5px solid rgba(255,255,255,0.10)',
        overflow: 'hidden',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '0.5px solid rgba(255,255,255,0.08)' }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(10,132,255,0.18)', color: '#0A84FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon style={{ width: 16, height: 16 }} strokeWidth={2} />
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: '-0.014em', color: '#FFFFFF' }}>{title}</h3>
          <p style={{ margin: 0, fontSize: 11, color: 'rgba(235,235,245,0.55)' }}>
            {count} item{count === 1 ? '' : 's'}
          </p>
        </div>
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(48,209,88,0.85)' }}>Live</span>
      </header>
      <div>
        {count === 0 ? (
          <p style={{ padding: '24px 16px', textAlign: 'center', fontSize: 13, color: 'rgba(235,235,245,0.45)' }}>
            {empty || 'Nothing yet.'}
          </p>
        ) : children}
      </div>
    </section>
  );
}