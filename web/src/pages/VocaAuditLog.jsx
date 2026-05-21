import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, Search, Download, Shield, Clock, User } from 'lucide-react';

const ACTION_COLORS = {
  CREATE: 'bg-success/10 text-success border-success/30',
  UPDATE: 'bg-primary/10 text-primary border-primary/30',
  DELETE: 'bg-destructive/10 text-destructive border-destructive/30',
  CONSENT: 'bg-warning/10 text-warning border-warning/30',
  EMERGENCY: 'bg-destructive/15 text-destructive border-destructive/40',
};

export default function VocaAuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { fetchLogs(); }, []);

  async function fetchLogs() {
    setLoading(true);
    const { data } = await supabase.from('audit_logs').select('*')
      .gte('created_at', dateFrom).lte('created_at', dateTo + 'T23:59:59')
      .order('created_at', { ascending: false }).limit(500);
    setLogs(data || []);
    setLoading(false);
  }

  const filtered = logs.filter(l => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (l.action || '').toLowerCase().includes(q)
      || (l.entity || '').toLowerCase().includes(q)
      || (l.carer_email || '').toLowerCase().includes(q);
  });

  function getActionColor(action) {
    for (const [prefix, cls] of Object.entries(ACTION_COLORS)) {
      if ((action || '').startsWith(prefix)) return cls;
    }
    return 'bg-muted text-muted-foreground border-border';
  }

  function exportCSV() {
    const rows = [
      ['Timestamp', 'Action', 'Entity', 'Carer Email', 'Participant ID', 'Details'],
      ...filtered.map(l => [l.created_at, l.action, l.entity, l.carer_email, l.participant_id, l.details || ''])
    ];
    const csv = rows.map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Layout>
      <div className="page-pad max-w-6xl mx-auto animate-fade-in">
        <PageHeader
          icon={Activity}
          title="Audit Log"
          subtitle="Complete timestamped record of every action by every carer"
          actions={
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-2 h-9">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
          }
        />

        {/* Compliance callout */}
        <div className="callout mb-5 flex items-start gap-3">
          <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            This audit log is immutable and records every data access and modification, including who made the change, when, and what was affected. Maintained per NDIS Practice Standards, the Australian Privacy Act 1988, and your organisation's governance obligations.
          </p>
        </div>

        {/* Filters */}
        <div className="card-cl p-3 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex flex-col gap-1.5 sm:col-span-1">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Action, entity, carer…" className="h-9 pl-9 rounded-xl" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">From</label>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 rounded-xl" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">To</label>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 rounded-xl" />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5 mb-5 ios-stagger">
          {[
            { label: 'Total Actions', value: filtered.length },
            { label: 'Unique Carers', value: new Set(filtered.map(l => l.carer_email)).size },
            { label: 'Affected', value: new Set(filtered.filter(l => l.participant_id).map(l => l.participant_id)).size },
          ].map(({ label, value }) => (
            <div key={label} className="card-cl ios-press p-3.5 text-center">
              <p className="text-[22px] font-bold text-foreground tabular tracking-[-0.014em]">{value}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Log table */}
        <div className="card-cl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">
              <span className="text-foreground font-mono">{filtered.length}</span> records
            </h2>
          </div>
          {loading ? (
            <div className="p-4 space-y-1.5">
              {[...Array(8)].map((_, i) => <div key={i} className="h-9 rounded bg-muted animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No audit records for this period.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-card-elevated sticky top-0">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider"><Clock className="w-3 h-3 inline mr-1" />Timestamp</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Action</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Entity</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider"><User className="w-3 h-3 inline mr-1" />Carer</th>
                    <th className="text-left px-4 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((log, i) => (
                    <tr key={log.id || i} className="hover:bg-accent transition-colors">
                      <td className="px-4 py-2.5 text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('en-AU', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant="outline" className={`text-[10px] font-semibold ${getActionColor(log.action)}`}>{log.action}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-muted-foreground capitalize font-mono">{log.entity}</td>
                      <td className="px-4 py-2.5 text-[12px] text-foreground">{log.carer_email || '—'}</td>
                      <td className="px-4 py-2.5 text-[11px] text-muted-foreground truncate max-w-xs font-mono">{log.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}