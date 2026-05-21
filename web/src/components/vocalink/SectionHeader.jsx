/**
 * SectionHeader — compact iOS-style section divider for cards/lists.
 * Used between major content groups on a page.
 */
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SectionHeader({ title, action, actionLabel = 'View all', icon: Icon }) {
  return (
    <div className="flex items-center justify-between mb-2.5 px-1">
      <div className="flex items-center gap-2 min-w-0">
        {Icon && <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
        <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] truncate">
          {title}
        </h2>
      </div>
      {action && (
        typeof action === 'string' ? (
          <Link to={action} className="ios-press flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:text-primary/80">
            {actionLabel} <ChevronRight className="w-3 h-3" />
          </Link>
        ) : action
      )}
    </div>
  );
}