/**
 * VocaBusinessDocumentations — owner-facing log of all participant documentation
 * entries, stamped with who wrote it and when.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import { getOrInitBusinessId } from '@/lib/businessId';
import { Input } from '@/components/ui/input';
import { FileText, Search, User, Clock, ChevronDown } from 'lucide-react';

const TYPE_LABELS = {
  case_note: 'Case Note',
  behaviour_incident: 'Behaviour Incident',
  abc_report: 'ABC Report',
  nutrition_log: 'Nutrition Log',
  general_note: 'General Note',
  shift_handover: 'Shift Handover',
};

function fmtDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function VocaBusinessDocumentations() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    base44.entities.ShiftDocumentation
      .filter({ business_id: businessId }, '-created_date', 200)
      .then(r => { setEntries(r || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [businessId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(e => {
      if (typeFilter !== 'all' && e.doc_type !== typeFilter) return false;
      if (!q) return true;
      return (
        e.participant_name?.toLowerCase().includes(q) ||
        e.worker_name?.toLowerCase().includes(q) ||
        e.title?.toLowerCase().includes(q) ||
        e.content?.toLowerCase().includes(q)
      );
    });
  }, [entries, query, typeFilter]);

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-3xl mx-auto">
        <div className="mb-5">
          <h1 className="ios-large-title text-foreground">Documentations</h1>
          <p className="ios-footnote mt-1">Every note logged across your business — auditable by who and when.</p>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search participant, worker, or content…" className="pl-9 h-10" />
          </div>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="h-10 rounded-md px-3 text-sm border border-input bg-card">
            <option value="all">All Types</option>
            {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="ios-footnote text-center py-10">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="ios-card py-12 px-6 text-center">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
            <p className="ios-title-2 text-foreground">No documentation yet</p>
            <p className="ios-footnote mt-1">Workers' shift notes will appear here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(e => <Entry key={e.id} entry={e} />)}
          </div>
        )}
      </PageTransition>
    </BusinessLayout>
  );
}

function Entry({ entry }) {
  const [open, setOpen] = useState(false);
  const label = TYPE_LABELS[entry.doc_type] || 'Note';

  return (
    <div className="ios-card overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="ios-press w-full text-left px-4 py-3 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-foreground truncate">
            {entry.title || label} — {entry.participant_name || 'Participant'}
          </p>
          <p className="ios-caption mt-0.5 flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1"><User className="w-3 h-3" /> {entry.worker_name || entry.created_by || 'Unknown'}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {fmtDateTime(entry.created_date)}</span>
            <span>·</span>
            <span className="uppercase tracking-wider font-semibold">{label}</span>
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground/60 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-3 animate-fade-in border-t border-border">
          <p className="text-[13px] text-foreground whitespace-pre-wrap mt-3">{entry.content || '—'}</p>
        </div>
      )}
    </div>
  );
}