/**
 * iOS-style page header — large title style on mobile, refined on desktop.
 *
 * Phone   (< sm): "Large Title" SF-style display, stacked
 * Tablet  (sm+):  inline with actions on the right
 * Desktop (lg+):  generous spacing, hairline divider
 */
export default function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <header className="
      mb-5 sm:mb-6 pb-4 sm:pb-5
      hairline-b
      flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4
      animate-ios-spring
    ">
      {/* Title cluster */}
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className="
            w-10 h-10 sm:w-11 sm:h-11 shrink-0
            rounded-2xl bg-primary/10 border border-primary/20
            flex items-center justify-center
            shadow-[0_2px_8px_hsl(var(--primary)/0.12)]
          ">
            <Icon className="w-[18px] h-[18px] text-primary" strokeWidth={2.25} />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="
            ios-large-title sm:!text-[22px] lg:!text-[26px]
            text-foreground truncate
          ">
            {title}
          </h1>
          {subtitle && (
            <p className="ios-footnote mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </header>
  );
}