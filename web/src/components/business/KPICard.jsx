/**
 * KPICard — compact metric tile used across the Business workspace.
 * iOS card aesthetic: rounded, hairline border, optional accent tone.
 */
export default function KPICard({ icon: Icon, label, value, sublabel, tone = 'default' }) {
  const toneClasses = {
    default: 'text-foreground',
    success: 'text-success',
    warning: 'text-warning',
    danger:  'text-destructive',
    muted:   'text-muted-foreground',
  }[tone] || 'text-foreground';

  return (
    <div className="ios-card p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="w-4 h-4" strokeWidth={1.75} />}
        <span className="text-[11px] font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl font-bold tabular tracking-tight ${toneClasses}`}>
        {value}
      </div>
      {sublabel && (
        <div className="text-[12px] text-muted-foreground leading-tight">{sublabel}</div>
      )}
    </div>
  );
}