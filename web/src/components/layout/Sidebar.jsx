import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Users, Layers, CalendarDays, MessageSquare,
  FileText, AlertTriangle, Settings, ShieldCheck, ClipboardList,
  Target, BookOpen, Activity, LogOut, Heart, ChevronLeft, ChevronRight,
  Bell, Scale
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { section: 'Care Management' },
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Participants', icon: Users, path: '/participants' },
  { label: 'Board Manager', icon: Layers, path: '/boards' },
  { label: 'Routine Builder', icon: CalendarDays, path: '/routines' },
  { label: 'Communication Log', icon: MessageSquare, path: '/communication-log' },

  { section: 'NDIS & Compliance' },
  { label: 'Goal Tracker', icon: Target, path: '/goals' },
  { label: 'Reports', icon: FileText, path: '/reports' },
  { label: 'Incident Reports', icon: AlertTriangle, path: '/incidents' },
  { label: 'Consent Manager', icon: Scale, path: '/consent' },

  { section: 'Safety & Admin' },
  { label: 'Emergency', icon: Heart, path: '/emergency', alert: true },
  { label: 'Audit Log', icon: ClipboardList, path: '/audit' },
  { label: 'Compliance', icon: ShieldCheck, path: '/compliance' },
  { label: 'Participant Rights', icon: BookOpen, path: '/rights' },
  { label: 'Settings', icon: Settings, path: '/settings' },
];

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();
  const { profile, signOut } = useAuth();

  return (
    <aside className={cn(
      "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300",
      collapsed ? "w-16" : "w-60"
    )}>
      {/* Logo */}
      <div className={cn("flex items-center gap-3 px-4 py-5 border-b border-sidebar-border", collapsed && "justify-center px-2")}>
        <div className="w-8 h-8 rounded-xl ndis-gradient flex items-center justify-center flex-shrink-0">
          <Activity className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <p className="text-sidebar-primary-foreground font-bold text-sm leading-tight">VocaLink</p>
            <p className="text-sidebar-foreground text-xs opacity-70">Care Portal</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {NAV_ITEMS.map((item, i) => {
          if (item.section) {
            return !collapsed ? (
              <p key={i} className="text-sidebar-foreground/40 text-[10px] font-semibold uppercase tracking-widest px-3 pt-4 pb-1">
                {item.section}
              </p>
            ) : <div key={i} className="border-t border-sidebar-border my-2 mx-2" />;
          }

          const Icon = item.icon;
          const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));

          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 group relative",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                collapsed && "justify-center px-0"
              )}
            >
              <Icon className={cn("w-4 h-4 flex-shrink-0", item.alert && !active && "text-red-400")} />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {item.alert && !collapsed && (
                <span className="ml-auto w-2 h-2 rounded-full bg-red-400 animate-pulse-soft" />
              )}
              {item.alert && collapsed && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className={cn("p-3 border-t border-sidebar-border", collapsed && "flex justify-center")}>
        {!collapsed ? (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full ndis-gradient flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {profile?.full_name?.charAt(0) || 'C'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sidebar-accent-foreground text-xs font-medium truncate">{profile?.full_name || 'Carer'}</p>
              <p className="text-sidebar-foreground/50 text-[10px] truncate capitalize">{profile?.role || 'Support Worker'}</p>
            </div>
            <button onClick={signOut} title="Sign out" className="text-sidebar-foreground/40 hover:text-red-400 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button onClick={signOut} title="Sign out" className="text-sidebar-foreground/40 hover:text-red-400 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-sidebar border border-sidebar-border flex items-center justify-center text-sidebar-foreground hover:bg-sidebar-accent transition-colors z-10"
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}