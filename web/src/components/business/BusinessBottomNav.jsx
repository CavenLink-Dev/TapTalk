/**
 * BusinessBottomNav — mobile tab bar for the Business Owner workspace.
 * Visible on phones only (hidden md+). Mirrors iOS tab bar.
 */
import { Link, useLocation } from 'react-router-dom';
import { Building2, Users, UserCog, Calendar, Settings } from 'lucide-react';

const TABS = [
  { label: 'Home',     icon: Building2, path: '/business' },
  { label: 'Roster',   icon: Calendar,  path: '/business/roster' },
  { label: 'Clients',  icon: Users,     path: '/business/clients' },
  { label: 'Workers',  icon: UserCog,   path: '/business/workers' },
  { label: 'Settings', icon: Settings,  path: '/business/settings' },
];

export default function BusinessBottomNav() {
  const location = useLocation();
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 ios-blur-tabbar hairline-t safe-bottom"
      style={{ height: 'var(--bottom-nav-total)' }}
    >
      <ul className="flex items-stretch justify-around h-[var(--bottom-nav-h)]">
        {TABS.map(({ label, icon: Icon, path }) => {
          const active = location.pathname === path || location.pathname.startsWith(path + '/');
          return (
            <li key={path} className="flex-1">
              <Link
                to={path}
                className={`relative flex flex-col items-center justify-center gap-0.5 h-full ios-press ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-semibold tracking-tight">{label}</span>
                {active && <span className="ios-tab-dot" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}