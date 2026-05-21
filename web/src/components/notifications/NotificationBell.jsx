/**
 * NotificationBell — global realtime notification dropdown.
 * Subscribes to the Notification entity via Supabase changefeed and
 * shows a badge + a popover list. Filters by the current role.
 *
 * Drop it into any layout's topbar.
 */
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { Bell, CheckCheck } from 'lucide-react';

function timeAgo(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export default function NotificationBell() {
  const { profile } = useVocaAuth();
  const role = profile?.role || profile?.user_type || 'support_worker';
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  async function load() {
    const rows = await base44.entities.Notification
      .filter({ target_role: role }, '-created_date', 30)
      .catch(() => []);
    setItems(rows || []);
  }

  useEffect(() => {
    load();
    // Realtime via Supabase — works if a matching public table exists.
    const ch = supabase.channel(`notifications-${role}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => load())
      .subscribe();
    return () => supabase.removeChannel(ch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, [open]);

  const unread = items.filter(i => !i.read).length;

  const markAllRead = async () => {
    const unreadItems = items.filter(i => !i.read);
    await Promise.all(unreadItems.map(i => base44.entities.Notification.update(i.id, { read: true })));
    load();
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className="ios-press relative w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted"
      >
        <Bell className="w-4 h-4" strokeWidth={2} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center tabular">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-[320px] max-h-[420px] overflow-hidden rounded-2xl shadow-xl z-50 flex flex-col"
          style={{ background: 'hsl(var(--popover))', border: '0.5px solid hsl(var(--border))' }}>
          <div className="flex items-center justify-between px-4 py-3 hairline-b">
            <p className="text-[14px] font-bold">Notifications</p>
            {unread > 0 && (
              <button onClick={markAllRead} className="ios-press text-[11px] font-semibold text-primary inline-flex items-center gap-1">
                <CheckCheck className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="overflow-y-auto">
            {items.length === 0 ? (
              <p className="text-[12px] text-muted-foreground text-center py-8">All caught up.</p>
            ) : items.map(n => (
              <Link
                to={n.link || '#'}
                key={n.id}
                onClick={() => { base44.entities.Notification.update(n.id, { read: true }); setOpen(false); }}
                className="flex items-start gap-3 px-4 py-3 hairline-b hover:bg-muted/60 transition-colors"
              >
                <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-transparent' : 'bg-primary'}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] truncate ${n.read ? 'text-muted-foreground' : 'font-bold text-foreground'}`}>{n.title}</p>
                  {n.body && <p className="text-[11px] text-muted-foreground truncate mt-0.5">{n.body}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground tabular shrink-0">{timeAgo(n.created_date)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}