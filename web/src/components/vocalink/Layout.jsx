/**
 * VocaLink Responsive Layout
 *
 * Breakpoint strategy:
 *   < 640px  (sm)  — compact phone: bottom tab bar, full-width overlay sidebar
 *   640–767px      — large phone: bottom tab bar, more breathing room
 *   768–1023px (md)— tablet portrait: bottom tab bar hidden, narrow icon-only sidebar rail
 *   1024–1279px(lg)— tablet landscape / small laptop: full sidebar (240px) + content
 *   1280px+  (xl)  — laptop / desktop: wider sidebar (256px), richer content areas
 *   1536px+ (2xl)  — wide desktop: max-width container, multi-column content
 */
import { Link, useLocation } from 'react-router-dom';
import { useVocaAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Users, Calendar, MessageSquare,
  FileText, AlertTriangle, Settings, Shield, ClipboardList,
  Target, BookOpen, Activity, LogOut, ChevronRight, Search, Stethoscope
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import GuestBanner from './GuestBanner';
import MobileBottomNav from './MobileBottomNav';
import BrandMark from './BrandMark';
import NotificationBell from '../notifications/NotificationBell';

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { label: 'Participants', icon: Users, path: '/participants' },
      { label: 'Calendar', icon: Calendar, path: '/boards' },
      { label: 'Routine Builder', icon: Calendar, path: '/routines' },
    ],
  },
  {
    label: 'Care',
    items: [
      { label: 'Comms Log', icon: MessageSquare, path: '/communications' },
      { label: 'Goal Tracker', icon: Target, path: '/goals' },
      { label: 'Support Plans', icon: BookOpen, path: '/support-plans' },
      { label: 'Therapist Submissions', icon: Stethoscope, path: '/therapist-submissions' },
      { label: 'Reports', icon: FileText, path: '/reports' },
    ],
  },
  {
    label: 'Compliance',
    items: [
      { label: 'Emergency', icon: AlertTriangle, path: '/emergency' },
      { label: 'Incidents', icon: ClipboardList, path: '/incidents' },
      { label: 'Consent', icon: Shield, path: '/consent' },
      { label: 'Audit Log', icon: Activity, path: '/audit' },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap(s => s.items);

/** Full sidebar nav item — used at lg+ */
function NavItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      onClick={onClick}
      className={`
        relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-md text-[13px] font-medium
        transition-colors duration-150 group min-h-[40px]
        ${active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground nav-active'
          : 'text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50'
        }
      `}
    >
      <Icon
        className={`w-4 h-4 shrink-0 transition-colors ${active ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 group-hover:text-sidebar-accent-foreground'}`}
        strokeWidth={active ? 2.25 : 1.75}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

/** Compact icon-only nav rail item — used at md (768–1023px) */
function RailItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      onClick={onClick}
      title={item.label}
      aria-label={item.label}
      className={`
        relative flex flex-col items-center justify-center w-12 h-12 rounded-lg
        transition-colors duration-150 mx-auto
        ${active
          ? 'bg-sidebar-accent text-primary'
          : 'text-sidebar-foreground/60 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50'
        }
      `}
    >
      {active && (
        <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-primary rounded-r-full" />
      )}
      <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
    </Link>
  );
}

export default function Layout({ children }) {
  const location = useLocation();
  const { profile, signOut } = useVocaAuth();

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'VC';

  const currentPage = ALL_NAV_ITEMS
    .find(i => location.pathname === i.path || location.pathname.startsWith(i.path + '/'));

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden flex-col">
      <GuestBanner />

      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* ── Compact icon rail (md only: 768–1023px) ── */}
        <aside className="
          hidden md:flex lg:hidden
          flex-col w-16 shrink-0 bg-sidebar border-r border-sidebar-border
        ">
          {/* Logo mark */}
          <div className="flex items-center justify-center h-14 border-b border-sidebar-border shrink-0">
            <BrandMark size={28} />
          </div>

          {/* Icon nav */}
          <nav className="flex-1 overflow-y-auto py-3 space-y-1 px-2">
            {ALL_NAV_ITEMS.map(item => {
              const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return <RailItem key={item.path} item={item} active={active} />;
            })}
          </nav>

          {/* Settings + user at bottom */}
          <div className="border-t border-sidebar-border py-2 px-2 space-y-1">
            <RailItem
              item={{ label: 'Settings', icon: Settings, path: '/settings' }}
              active={location.pathname === '/settings'}
            />
            <button
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex flex-col items-center justify-center w-12 h-12 rounded-lg mx-auto text-sidebar-foreground/50 hover:text-destructive transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </aside>

        {/* ── Full sidebar (lg+: persistent) ── */}
        <aside className="
          hidden lg:flex
          fixed lg:relative inset-y-0 left-0 z-40
          flex-col w-64 bg-sidebar border-r border-sidebar-border
        "
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Logo block */}
          <div className="flex items-center gap-3 px-4 py-4 h-14 border-b border-sidebar-border shrink-0">
            <BrandMark size={30} />
            <div className="leading-tight min-w-0">
              <div className="text-sidebar-accent-foreground font-bold text-sm tracking-tight truncate">VocaLink Care</div>
              <div className="text-sidebar-foreground/60 text-[10px] font-medium uppercase tracking-wider">NDIS Portal</div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-5">
            {NAV_SECTIONS.map(section => (
              <div key={section.label}>
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-sidebar-foreground/40">
                  {section.label}
                </div>
                <div className="space-y-0.5">
                  {section.items.map(item => {
                    const active = location.pathname === item.path
                      || location.pathname.startsWith(item.path + '/');
                    return (
                      <NavItem
                        key={item.path}
                        item={item}
                        active={active}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Settings + user */}
          <div className="border-t border-sidebar-border p-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}>
            <NavItem
              item={{ label: 'Settings', icon: Settings, path: '/settings' }}
              active={location.pathname === '/settings'}
            />
            <div className="flex items-center gap-2.5 px-3 py-2.5 mt-1 rounded-md hover:bg-sidebar-accent/50 transition-colors group min-h-[44px]">
              <Avatar className="w-7 h-7 ring-1 ring-sidebar-border shrink-0">
                <AvatarFallback className="bg-primary text-primary-foreground text-[10px] font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sidebar-accent-foreground text-xs font-semibold truncate">
                  {profile?.full_name || 'Carer'}
                </p>
                <p className="text-sidebar-foreground/50 text-[10px] truncate capitalize">
                  {profile?.role?.replace(/_/g, ' ') || 'Support Worker'}
                </p>
              </div>
              <button
                onClick={signOut}
                className="text-sidebar-foreground/40 hover:text-destructive transition-colors p-1 -mr-1"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* ── Main content area ── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* ── Topbar — desktop only (lg+), hidden on mobile ── */}
          <header className="
            hidden lg:flex items-center gap-2 sm:gap-3 px-4 lg:px-6 h-14
            ios-blur hairline-b
            shrink-0 safe-top sticky top-0 z-20
          ">
            {/* Breadcrumb — md+ */}
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-muted-foreground">VocaLink</span>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50" />
              <span className="text-foreground font-medium truncate">{currentPage?.label || 'Home'}</span>
            </div>

            {/* Search */}
            <div className="relative ml-4 flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search participants, boards…"
                className="pl-8 h-8 text-xs bg-card border-border"
              />
            </div>

            <div className="flex-1" />
            <NotificationBell />
            <Badge
              variant="outline"
              className="hidden xl:flex gap-1.5 text-[10px] font-semibold uppercase tracking-wider h-7 px-2 border-success/30 text-success bg-success/5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              NDIS Compliant
            </Badge>
          </header>

          {/* ── Page content ── */}
          <main className="flex-1 overflow-y-auto pb-nav-safe lg:pb-0">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom nav — hidden at md+ */}
      <MobileBottomNav />
    </div>
  );
}