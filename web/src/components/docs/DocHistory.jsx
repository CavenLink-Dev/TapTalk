import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { History, ChevronDown } from 'lucide-react';

const DOC_TYPE_LABELS = {
  behaviour_incident: 'Behaviour Incident',
  abc_report: 'ABC Report',
  case_note: 'Case Note / Progress Note',
  nutrition_log: 'Nutrition Support Log',
  general_note: 'General Note',
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Records' },
  { value: 'behaviour_incident', label: 'Behaviour Incidents' },
  { value: 'abc_report', label: 'ABC Reports' },
  { value: 'case_note', label: 'Case Notes' },
  { value: 'nutrition_log', label: 'Nutrition Logs' },
  { value: 'general_note', label: 'General Notes' },
];

const TYPE_COLORS = {
  behaviour_incident: 'bg-destructive/10 text-destructive border-destructive/25',
  abc_report: 'bg-warning/10 text-warning border-warning/25',
  case_note: 'bg-primary/10 text-primary border-primary/25',
  nutrition_log: 'bg-success/10 text-success border-success/25',
  general_note: 'bg-muted text-muted-foreground border-border',
};

const ABBRS = {
  behaviour_incident: 'BI',
  abc_report: 'ABC',
  case_note: 'CN',
  nutrition_log: 'NL',
  general_note: 'GN',
};

function HistoryEntry({ entry }) {
  const [expanded, setExpanded] = useState(false);
  const data = typeof entry.data === 'string' ? JSON.parse(entry.data) : entry.data;
  const colorClass = TYPE_COLORS[entry.doc_type] || TYPE_COLORS.general_note;
  const abbr = ABBRS[entry.doc_type] || 'GN';

  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setExpanded(v => !v)}
        className="ios-press w-full flex items-center gap-3 px-4 py-3 text-left"
      >
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-[11px] shrink-0 border ${colorClass}`}>
          {abbr}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-[13px] leading-snug">{DOC_TYPE_LABELS[entry.doc_type] || 'Note'}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {entry.created_at ? new Date(entry.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
            {entry.created_by_name ? ` · ${entry.created_by_name}` : ''}
          </p>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground/50 shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && data && (
        <div className="px-4 pb-3 animate-fade-in">
          <div className="bg-muted/50 rounded-xl p-3 space-y-2">
            {Object.entries(data).filter(([, v]) => v).map(([k, v]) => (
              <div key={k}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">
                  {k.replace(/_/g, ' ')}
                </p>
                <p className="text-[13px] text-foreground leading-relaxed">{String(v)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DocHistory({ participantId, refresh, isGuest }) {
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isGuest) { setRecords([]); setLoading(false); return; }
    setLoading(true);
    let q = supabase.from('participant_doc_entries').select('*').eq('participant_id', participantId).order('created_at', { ascending: false }).limit(50);
    if (filter !== 'all') q = q.eq('doc_type', filter);
    q.then(({ data }) => { setRecords(data || []); setLoading(false); });
  }, [participantId, filter, refresh]);

  return (
    <div>
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground/70">History</p>
        </div>
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="text-[12px] font-semibold text-foreground bg-card border border-border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
        >
          {FILTER_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="ios-card overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-2">
            {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : records.length === 0 ? (
          <div className="py-10 text-center">
            <History className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-[13px] text-muted-foreground">No records yet{filter !== 'all' ? ' for this type' : ''}.</p>
          </div>
        ) : (
          <div>
            {records.map(r => <HistoryEntry key={r.id} entry={r} />)}
          </div>
        )}
      </div>
    </div>
  );
}