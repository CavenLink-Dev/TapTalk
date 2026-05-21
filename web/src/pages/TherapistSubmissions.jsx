/**
 * TherapistSubmissions — timeline of everything a Practitioner has submitted
 * for the participants this Support Worker (or Business Owner) is connected to.
 *
 * Reachable from the FAB and from the Docs area.
 */
import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import Layout from '@/components/vocalink/Layout';
import PageTransition from '@/components/vocalink/PageTransition';
import { Input } from '@/components/ui/input';
import {
  Stethoscope, Target, NotebookPen, ClipboardList, AlertTriangle, FileText, Upload, Search, ExternalLink,
} from 'lucide-react';

const TYPE_META = {
  progress_note: { label: 'Progress Note', icon: NotebookPen, color: '#0A84FF' },
  goal:          { label: 'Goal',          icon: Target,      color: '#30D158' },
  plan:          { label: 'Plan',          icon: FileText,    color: '#BF5AF2' },
  task:          { label: 'Task',          icon: ClipboardList, color: '#FF9F0A' },
  incident:      { label: 'Incident',      icon: AlertTriangle, color: '#FF453A' },
  document:      { label: 'Document',      icon: Upload,      color: '#64D2FF' },
};

function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function dayLabel(iso) {
  const d = new Date(iso); const t = new Date(); const y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function TherapistSubmissions() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    let mounted = true;
    base44.entities.PractitionerSubmission
      .list('-created_date', 200)
      .then((rows) => { if (mounted) { setItems(rows || []); setLoading(false); } })
      .catch(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(i => {
      if (typeFilter !== 'all' && i.submission_type !== typeFilter) return false;
      if (!q) return true;
      return (
        i.title?.toLowerCase().includes(q) ||
        i.content?.toLowerCase().includes(q) ||
        i.participant_name?.toLowerCase().includes(q) ||
        i.practitioner_name?.toLowerCase().includes(q)
      );
    });
  }, [items, query, typeFilter]);

  // Group by day
  const groups = useMemo(() => {
    const buckets = new Map();
    filtered.forEach(i => {
      const key = dayLabel(i.created_date);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(i);
    });
    return Array.from(buckets.entries());
  }, [filtered]);

  return (
    <Layout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-3xl mx-auto">
        <div className="mb-5">
          <p className="ios-footnote text-muted-foreground uppercase tracking-wider font-semibold">Docs</p>
          <h1 className="ios-large-title text-foreground">Therapist Submissions</h1>
          <p className="ios-footnote mt-1">Everything practitioners have shared for your participants.</p>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, participant, or content…" className="pl-9 h-10" />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-10 rounded-md px-3 text-sm border border-input bg-card">
            <option value="all">All Types</option>
            {Object.entries(TYPE_META).map(([v, m]) => <option key={v} value={v}>{m.label}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="ios-footnote text-center py-10">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="ios-card py-12 px-6 text-center">
            <Stethoscope className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
            <p className="ios-title-2 text-foreground">No submissions yet</p>
            <p className="ios-footnote mt-1">Items submitted by linked practitioners will appear here in real time.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map(([day, list]) => (
              <div key={day}>
                <p className="ios-footnote text-muted-foreground uppercase tracking-wider font-semibold mb-2 px-1">{day}</p>
                <ol className="relative space-y-2 pl-5 before:absolute before:left-[7px] before:top-1 before:bottom-1 before:w-px before:bg-border">
                  {list.map((s) => <TimelineRow key={s.id} item={s} />)}
                </ol>
              </div>
            ))}
          </div>
        )}
      </PageTransition>
    </Layout>
  );
}

function TimelineRow({ item }) {
  const meta = TYPE_META[item.submission_type] || TYPE_META.progress_note;
  const Icon = meta.icon;
  return (
    <li className="relative">
      <span
        className="absolute -left-[14px] top-3 w-3 h-3 rounded-full ring-4 ring-background"
        style={{ background: meta.color }}
      />
      <div className="ios-card px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: `${meta.color}22`, color: meta.color }}>
                <Icon className="w-3 h-3" /> {meta.label}
              </span>
              <span className="text-[11px] text-muted-foreground">{fmt(item.created_date)}</span>
            </div>
            <p className="text-[14px] font-bold text-foreground truncate">{item.title || meta.label}</p>
            <p className="ios-caption mt-0.5 truncate">
              {item.practitioner_name || 'Practitioner'} · {item.participant_name || 'Participant'}
            </p>
            {item.content && (
              <p className="text-[12px] text-muted-foreground mt-1.5 line-clamp-3 whitespace-pre-wrap">{item.content}</p>
            )}
            {item.due_date && (
              <p className="text-[11px] mt-1 font-semibold" style={{ color: meta.color }}>Due {item.due_date}</p>
            )}
          </div>
          {item.file_url && (
            <a href={item.file_url} target="_blank" rel="noopener noreferrer" aria-label="Open file"
              className="ios-press w-9 h-9 rounded-md hover:bg-muted flex items-center justify-center text-primary shrink-0">
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}