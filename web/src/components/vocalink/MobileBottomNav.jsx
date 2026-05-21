/**
 * iOS-style bottom tab bar — edge-to-edge, translucent vibrancy,
 * spring "magnify & pop" active state with a top accent bar.
 * Hidden at md+ where sidebar/rail takes over.
 */
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, FileText, Settings } from 'lucide-react';

const TABS = [
{ label: 'Home', icon: LayoutDashboard, path: '/dashboard' },
{ label: 'Calendar', icon: Calendar, path: '/boards' },
{ label: 'Participants', icon: Users, path: '/participants' },
{ label: 'Docs', icon: FileText, path: '/documentations' },
{ label: 'Settings', icon: Settings, path: '/settings' }];


export default function MobileBottomNav() {
  const location = useLocation();

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-50 ios-blur-tabbar hairline-t rounded-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Primary">
      
      <div className="flex items-stretch justify-between w-full">
        {TABS.map(({ label, icon: Icon, path }) => {
          const active = location.pathname === path || location.pathname.startsWith(path + '/');
          const accent = 'hsl(var(--primary))';
          return (
            <Link
              key={path}
              to={path}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={`
                ios-press flex-1 flex flex-col items-center justify-center gap-0.5 relative
                min-h-[54px] py-1.5 rounded-xl
                ${active ?
              'text-primary' :
              'text-sidebar-foreground/60 hover:text-sidebar-accent-foreground'}
              `
              }
              style={{ transition: 'color 280ms cubic-bezier(0.32,0.72,0,1)' }}>
              
              {/* Top accent bar — short, thick, no glow */}
              <span
                aria-hidden
                className="absolute top-0 left-1/2 rounded-full text-justify"
                style={{
                  background: accent,
                  height: '5px',
                  width: active ? '32px' : '0px',
                  transform: 'translateX(-50%)',
                  transition: 'width 380ms cubic-bezier(0.32,0.72,0,1), opacity 220ms ease',
                  opacity: active ? 1 : 0
                }} />
              

              {/* Icon — magnify & pop spring */}
              <span
                aria-hidden
                className="flex items-center justify-center"
                style={{
                  transform: active ? 'translateY(-2px) scale(1.18)' : 'scale(1)',
                  transition: 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}>
                
                <Icon
                  className="w-[22px] h-[22px] px-1"
                  strokeWidth={active ? 2.4 : 1.8}
                  fill={active ? 'currentColor' : 'none'}
                  fillOpacity={active ? 0.14 : 0} />
                
              </span>

              <span
                className="leading-none tracking-tight capitalize text-xs font-bold text-justify"
                style={{
                  letterSpacing: '-0.005em',
                  opacity: active ? 1 : 0.85,
                  transform: active ? 'translateY(1px)' : 'translateY(0)',
                  transition: 'transform 320ms cubic-bezier(0.32,0.72,0,1), opacity 220ms ease'
                }}>
                
                {label}
              </span>
            </Link>);

        })}
      </div>
    </nav>);

}