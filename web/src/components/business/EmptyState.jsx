/**
 * EmptyState — friendly empty-list placeholder used across business pages.
 */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="ios-card p-8 flex flex-col items-center justify-center text-center gap-3">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
          <Icon className="w-6 h-6 text-muted-foreground" strokeWidth={1.75} />
        </div>
      )}
      <div className="space-y-1">
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}