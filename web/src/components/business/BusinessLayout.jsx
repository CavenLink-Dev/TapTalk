/**
 * BusinessLayout — sidebar/nav shell for the Business Owner workspace.
 * Reuses VocaLink visual language (translucent, hairline borders, iOS feel)
 * but swaps the navigation set to business-focused destinations.
 */
import { Link, useLocation } from 'react-router-dom';
import { useVocaAuth } from '@/context/AuthContext';
import {
  Building2, Users, UserCog,
  ShieldCheck, Settings, LogOut, ChevronRight,
  Calendar, FileText, UserSquare2
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import GuestBanner from '../vocalink/GuestBanner';
import BrandMark from '../vocalink/BrandMark';
import BusinessBottomNav from './BusinessBottomNav';
import BusinessFAB from './BusinessFAB';
import NotificationBell from '../notifications/NotificationBell';

const NAV_SECTIONS = [
  {
    label: 'Operations',
    items: [
      { label: 'Dashboard', icon: Building2, path: '/business' },
      { label: 'Clients', icon: Users, path: '/business/clients' },
      { label: 'Workers', icon: UserCog, path: '/business/workers' },
      { label: 'Roster', icon: Calendar, path: '/business/roster' },
      { label: 'Documentations', icon: FileText, path: '/business/documentations' },
      { label: 'All Profiles', icon: UserSquare2, path: '/business/profiles' },
    ],
  },
  {
    label: 'Governance',
    items: [
      { label: 'Compliance', icon: ShieldCheck, path: '/business/compliance' },
      { label: 'Settings', icon: Settings, path: '/business/settings' },
    ],
  },
];

const ALL = NAV_SECTIONS.flatMap(s => s.items);

function NavItem({ item, active }) {
  const ItemIcon = item.icon;
  return (
    <Link
      to={item.path}
      className={`
        relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-md text-[13px] font-medium
        transition-colors duration-150 group min-h-[40px]
        ${active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground nav-active'
          : 'text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50'
        }
      `}
    >
      <ItemIcon className={`w-4 h-4 shrink-0 ${active ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/70'}`} strokeWidth={active ? 2.25 : 1.75} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function RailItem({ item, active }) {
  const ItemIcon = item.icon;
  return (
    <Link
      to={item.path}
      title={item.label}
      aria-label={item.label}
      className={`
        relative flex flex-col items-center justify-center w-12 h-12 rounded-lg mx-auto
        transition-colors duration-150
        ${active ? 'bg-sidebar-accent text-primary' : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50'}
      `}
    >
      {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-primary rounded-r-full" />}
      <ItemIcon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
    </Link>
  );
}

export default function BusinessLayout({ children }) {
  const location = useLocation();
  const { profile, signOut } = useVocaAuth();

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'BO';

  const current = ALL.find(i => location.pathname === i.path || location.pathname.startsWith(i.path + '/'));
  const businessName = profile?.business_name || profile?.legal_entity_name || 'Your Business';

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden flex-col">
      <GuestBanner />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Icon rail (md only) */}
        <aside className="hidden md:flex lg:hidden flex-col w-16 shrink-0 bg-sidebar border-r border-sidebar-border">
          <div className="flex items-center justify-center h-14 border-b border-sidebar-border shrink-0">
            <BrandMark size={28} />
          </div>
          <nav className="flex-1 overflow-y-auto py-3 space-y-1 px-2">
            {ALL.map(item => (
              <RailItem
                key={item.path}
                item={item}
                active={location.pathname === item.path || location.pathname.startsWith(item.path + '/')}
              />
            ))}
          </nav>
          <div className="border-t border-sidebar-border py-2 px-2">
            <button
              onClick={signOut}
              title="Sign out"
              className="flex flex-col items-center justify-center w-12 h-12 rounded-lg mx-auto text-sidebar-foreground/50 hover:text-destructive transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </aside>

        {/* Full sidebar (lg+) */}
        <aside className="hidden lg:flex flex-col w-64 bg-sidebar border-r border-sidebar-border shrink-0">
          <div className="flex items-center gap-3 px-4 py-4 h-14 border-b border-sidebar-border shrink-0">
            <BrandMark size={30} />
            <div className="leading-tight min-w-0">
              <div className="text-sidebar-accent-foreground font-bold text-sm tracking-tight truncate">{businessName}</div>
              <div className="text-sidebar-foreground/60 text-[10px] font-medium uppercase tracking-wider">Business Owner</div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-5">
            {NAV_SECTIONS.map(section => (
              <div key={section.label}>
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-sidebar-foreground/40">
                  {section.label}
                </div>
                <div className="space-y-0.5">
                  {section.items.map(item => (
                    <NavItem
                      key={item.path}
                      item={item}
                      active={location.pathname === item.path || location.pathname.startsWith(item.path + '/')}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-sidebar-border p-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}>
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-md hover:bg-sidebar-accent/50 transition-colors min-h-[44px]">
              <Avatar className="w-7 h-7 ring-1 ring-sidebar-border shrink-0">
                <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sidebar-accent-foreground text-xs font-semibold truncate">
                  {profile?.full_name || 'Business Owner'}
                </p>
                <p className="text-sidebar-foreground/50 text-[10px] truncate">
                  ABN ending {(profile?.abn || '').slice(-4) || '—'}
                </p>
              </div>
              <button
                onClick={signOut}
                className="text-sidebar-foreground/40 hover:text-destructive transition-colors p-1 -mr-1"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Topbar — desktop */}
          <header className="hidden lg:flex items-center gap-2 sm:gap-3 px-4 lg:px-6 h-14 ios-blur hairline-b shrink-0 safe-top sticky top-0 z-20">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-muted-foreground">{businessName}</span>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50" />
              <span className="text-foreground font-medium truncate">{current?.label || 'Dashboard'}</span>
            </div>
            <div className="flex-1" />
            <NotificationBell />
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider h-7 px-2 rounded-full border border-success/30 text-success bg-success/5">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              {profile?.ndis_registered ? 'NDIS Registered' : 'Unregistered Provider'}
            </span>
          </header>

          <main className="flex-1 overflow-y-auto pb-nav-safe lg:pb-0">
            {children}
          </main>
        </div>
      </div>

      <BusinessBottomNav />
      <BusinessFAB />
    </div>
  );
}