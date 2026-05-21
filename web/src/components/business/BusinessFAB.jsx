/**
 * BusinessFAB — Owner-side circular plus button matching the Support Worker FAB.
 * Quick actions tuned to the owner workflow.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X, Users, UserCog, Calendar, FileText, ShieldAlert, Stethoscope } from 'lucide-react';

const ACTIONS = [
  { label: 'Schedule Shift',     icon: Calendar,    to: '/business/roster' },
  { label: 'Add Client',         icon: Users,       to: '/business/clients' },
  { label: 'Invite Worker',      icon: UserCog,     to: '/business/workers' },
  { label: 'Therapist Inbox',    icon: Stethoscope, to: '/business/therapist-submissions' },
  { label: 'New Documentation',  icon: FileText,    to: '/business/documentations' },
  { label: 'Compliance',         icon: ShieldAlert, to: '/business/compliance' },
];

export default function BusinessFAB() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, [open]);

  return (
    <div
      ref={ref}
      className="fixed right-4 z-40 flex flex-col items-end gap-3"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + var(--bottom-nav-h) + 16px)' }}
    >
      {open && (
        <div className="flex flex-col items-end gap-2 animate-ios-spring">
          {ACTIONS.map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.label}
                onClick={() => { setOpen(false); navigate(a.to); }}
                className="ios-press flex items-center gap-2.5 h-11 pl-4 pr-3 rounded-2xl"
                style={{ background: 'hsl(var(--card))', border: '0.5px solid hsl(var(--border))' }}
              >
                <span className="text-[13px] font-semibold text-foreground">{a.label}</span>
                <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 bg-primary/10 text-primary">
                  <Icon className="w-3.5 h-3.5" strokeWidth={2.25} />
                </div>
              </button>
            );
          })}
        </div>
      )}
      <button
        onClick={() => setOpen(v => !v)}
        className="ios-press w-14 h-14 rounded-full flex items-center justify-center bg-primary text-primary-foreground md:w-12 md:h-12"
        style={{ boxShadow: '0 6px 24px hsl(var(--primary) / 0.30)' }}
        aria-label={open ? 'Close menu' : 'Quick actions'}
      >
        {open
          ? <X className="w-5 h-5" strokeWidth={2.5} />
          : <Plus className="w-6 h-6" strokeWidth={2.5} />
        }
      </button>
    </div>
  );
}