import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageSquare, Zap, Filter, TrendingUp, BarChart2 } from 'lucide-react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function CommunicationLog() {
  const [logs, setLogs] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [selectedP, setSelectedP] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    fetchParticipants();
    fetchLogs();
    const sub = supabase
      .channel('comm-logs-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'communication_logs' }, payload => {
        setLogs(l => [{ ...payload.new, isNew: true }, ...l.slice(0, 99)]);
      })
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [selectedP, dateFrom, dateTo]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant');
    setParticipants(data || []);
  };

  const fetchLogs = async () => {
    let query = supabase.from('communication_logs').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(100);
    if (selectedP !== 'all') query = query.eq('user_id', selectedP);
    if (dateFrom) query = query.gte('created_at', dateFrom);
    if (dateTo) query = query.lte('created_at', dateTo + 'T23:59:59');
    const { data } = await query;
    setLogs(data || []);
    buildChartData(data || []);
    setLoading(false);
  };

  const buildChartData = (data) => {
    const byDay = {};
    data.forEach(l => {
      const day = l.created_at ? format(new Date(l.created_at), 'EEE') : 'Unknown';
      byDay[day] = (byDay[day] || 0) + 1;
    });
    setChartData(Object.entries(byDay).map(([day, count]) => ({ day, count })).slice(-7));
  };

  const typeColor = (t) => ({
    symbol: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40',
    phrase: 'bg-green-100 text-green-700 dark:bg-green-950/40',
    emergency: 'bg-red-100 text-red-700 dark:bg-red-950/40',
    sentence: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40',
  }[t] || 'bg-gray-100 text-gray-600');

  // Most used words
  const topWords = logs.reduce((acc, l) => {
    (l.content || '').split(' ').filter(w => w.length > 2).forEach(w => { acc[w] = (acc[w] || 0) + 1; });
    return acc;
  }, {});
  const topWordList = Object.entries(topWords).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Communication Log" subtitle="Live feed of participant communication activity" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 bg-card border border-border/50 rounded-xl p-4">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select value={selectedP} onChange={e => setSelectedP(e.target.value)} className="h-8 rounded-md border border-input bg-background px-3 text-xs">
            <option value="all">All Participants</option>
            {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-8 text-xs w-36" />
          <span className="text-xs text-muted-foreground">to</span>
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-8 text-xs w-36" />
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={fetchLogs}>Apply</Button>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
            <Zap className="w-3 h-3 text-green-500" /> Live
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Log Feed */}
          <div className="lg:col-span-2">
            <Card className="border-border/50">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  Communication Feed
                </CardTitle>
                <Badge variant="secondary" className="text-xs">{logs.length} entries</Badge>
              </CardHeader>
              <CardContent className="p-0 max-h-[500px] overflow-y-auto">
                {loading ? (
                  Array(8).fill(0).map((_, i) => (
                    <div key={i} className="flex gap-3 px-5 py-3 border-b border-border/30">
                      <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
                        <div className="h-2.5 bg-muted rounded animate-pulse w-1/3" />
                      </div>
                    </div>
                  ))
                ) : logs.length === 0 ? (
                  <div className="py-16 text-center text-muted-foreground">
                    <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-20" />
                    <p className="text-sm">No communications found</p>
                  </div>
                ) : logs.map((log, i) => (
                  <div key={log.id || i} className={`flex items-start gap-3 px-5 py-3 border-b border-border/30 last:border-0 transition-colors ${log.isNew ? 'bg-primary/5' : 'hover:bg-muted/20'}`}>
                    <div className="w-8 h-8 rounded-full ndis-gradient flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {log.profiles?.full_name?.charAt(0) || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-foreground">{log.content || log.phrase || 'Symbol tapped'}</p>
                        <Badge className={`text-[9px] h-4 ${typeColor(log.type)}`}>{log.type || 'symbol'}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {log.profiles?.full_name || 'Participant'} · {log.created_at ? format(new Date(log.created_at), 'd MMM, HH:mm') : '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Insights */}
          <div className="space-y-4">
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <BarChart2 className="w-4 h-4" /> Activity (7 days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> Most Used Words
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {topWordList.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No data yet</p>
                ) : topWordList.map(([word, count]) => (
                  <div key={word} className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground flex-1 truncate">{word}</span>
                    <div className="h-1.5 rounded-full bg-primary/20 flex-[2]">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min((count / topWordList[0][1]) * 100, 100)}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground w-6 text-right">{count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}