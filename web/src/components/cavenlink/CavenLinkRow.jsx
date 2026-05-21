/**
 * CavenLinkRow — minimal row used inside CavenLinkSection.
 */
export default function CavenLinkRow({ title, subtitle, trailing, accent }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 16px',
        borderTop: '0.5px solid rgba(255,255,255,0.06)',
      }}
    >
      {accent && (
        <span
          style={{
            width: 8, height: 8, borderRadius: 999,
            background: accent, flexShrink: 0,
          }}
        />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.011em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title}
        </p>
        {subtitle && (
          <p style={{ margin: '2px 0 0', fontSize: 11, color: 'rgba(235,235,245,0.55)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {subtitle}
          </p>
        )}
      </div>
      {trailing && (
        <span style={{ fontSize: 11, color: 'rgba(235,235,245,0.5)', fontVariantNumeric: 'tabular-nums' }}>{trailing}</span>
      )}
    </div>
  );
}