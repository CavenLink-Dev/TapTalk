import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  MessageSquare, Search, TrendingUp,
  Clock, Users, BarChart2, RefreshCw
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import IOSSelect from '@/components/vocalink/IOSSelect';

const TYPE_COLORS = {
  symbol: 'bg-primary/10 text-primary border-primary/30',
  phrase: 'bg-success/10 text-success border-success/30',
  sentence: 'bg-warning/10 text-warning border-warning/30',
  emergency: 'bg-destructive/10 text-destructive border-destructive/30',
};

export default function VocaCommunications() {
  const [participants, setParticipants] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPart, setSelectedPart] = useState('all');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, display_name').eq('user_type', 'participant')
      .then(({ data }) => setParticipants(data || []));
  }, []);

  useEffect(() => {
    fetchLogs();
    const ch = supabase.channel('comms-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'communication_logs' }, payload => {
        setLogs(prev => [payload.new, ...prev]);
      }).subscribe();
    return () => supabase.removeChannel(ch);
  }, [selectedPart, dateFrom, dateTo]);

  async function fetchLogs() {
    setLoading(true);
    let q = supabase.from('communication_logs').select('*, profiles(full_name, display_name)')
      .gte('created_at', dateFrom).lte('created_at', dateTo + 'T23:59:59')
      .order('created_at', { ascending: false }).limit(200);
    if (selectedPart !== 'all') q = q.eq('user_id', selectedPart);
    const { data } = await q;
    setLogs(data || []);
    setLoading(false);
  }

  const filtered = logs.filter(l => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (l.content || '').toLowerCase().includes(q) || (l.type || '').toLowerCase().includes(q);
  });

  const wordFreq = {};
  filtered.forEach(l => {
    (l.content || '').split(/\s+/).filter(w => w.length > 2).forEach(w => {
      wordFreq[w.toLowerCase()] = (wordFreq[w.toLowerCase()] || 0) + 1;
    });
  });
  const topWords = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count }));

  const dailyMap = {};
  filtered.forEach(l => {
    const d = l.created_at?.split('T')[0];
    if (d) dailyMap[d] = (dailyMap[d] || 0) + 1;
  });
  const dailyData = Object.entries(dailyMap).sort().map(([date, count]) => ({
    date: new Date(date).toLocaleDateString('en-AU', { month: 'short', day: 'numeric' }), count
  }));

  return (
    <Layout>
      <div className="page-pad max-w-7xl mx-auto animate-fade-in">
        <PageHeader
          icon={MessageSquare}
          title="Communication Log"
          subtitle="Live feed of all participant communication activity"
          actions={
            <Button variant="outline" size="sm" onClick={fetchLogs} className="gap-2 h-9">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          }
        />

        {/* Filters */}
        <div className="card-cl p-3 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <IOSSelect
            label="Participant"
            value={selectedPart}
            onChange={e => setSelectedPart(e.target.value)}
            options={[
              { value: 'all', label: 'All Participants' },
              ...participants.map(p => ({ value: p.id, label: p.full_name || p.display_name })),
            ]}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">From</label>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 rounded-xl" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">To</label>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 rounded-xl" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search content…" className="h-9 pl-9 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5 ios-stagger">
          {[
            { label: 'Total Comms', value: filtered.length, icon: MessageSquare },
            { label: 'Unique Symbols', value: new Set(filtered.map(l => l.content)).size, icon: BarChart2 },
            { label: 'Active Users', value: new Set(filtered.map(l => l.user_id)).size, icon: Users },
            { label: 'Peak Day', value: dailyData.length > 0 ? dailyData.reduce((a, b) => a.count > b.count ? a : b, { count: 0 }).date || '—' : '—', icon: TrendingUp },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="card-cl ios-press p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0">
                <Icon className="w-[15px] h-[15px] text-primary" strokeWidth={2.25} />
              </div>
              <div className="min-w-0">
                <p className="text-[18px] font-bold text-foreground tabular leading-tight tracking-[-0.014em]">{value}</p>
                <p className="text-[11px] text-muted-foreground truncate font-medium">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts */}
        {dailyData.length > 0 && (
          <div className="grid lg:grid-cols-2 gap-4 mb-5">
            <div className="card-cl p-4">
              <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Daily Activity</h3>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} stroke="hsl(var(--border))" />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} stroke="hsl(var(--border))" />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card-cl p-4">
              <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">Top Words / Symbols</h3>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={topWords} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} stroke="hsl(var(--border))" />
                  <YAxis type="category" dataKey="word" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={70} stroke="hsl(var(--border))" />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Activity feed */}
        <div className="card-cl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Activity Feed</h3>
            <Badge variant="outline" className="text-[10px] gap-1.5 bg-success/5 border-success/30 text-success font-semibold">
              <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
              Live
            </Badge>
          </div>
          {loading ? (
            <div className="p-4 space-y-2">
              {[...Array(5)].map((_, i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No communication data for this period.</p>
            </div>
          ) : (
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {filtered.map((log, i) => (
                <div key={log.id || i} className="flex items-start gap-3 px-4 py-3 hover:bg-accent transition-colors">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-white text-[11px] font-bold shrink-0 mt-0.5 shadow-[0_2px_6px_rgba(0,0,0,0.12)]">
                    {(log.profiles?.full_name || log.profiles?.display_name || 'P').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13px] font-semibold text-foreground">
                        {log.profiles?.full_name || log.profiles?.display_name || 'Participant'}
                      </span>
                      {log.type && (
                        <Badge variant="outline" className={`text-[10px] font-semibold ${TYPE_COLORS[log.type] || ''}`}>
                          {log.type}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-0.5 truncate">{log.content || log.phrase || '—'}</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(log.created_at).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}