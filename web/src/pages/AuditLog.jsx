import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ClipboardList, Filter, Download, Shield } from 'lucide-react';
import { format } from 'date-fns';

const ACTION_COLORS = {
  create: 'bg-green-100 text-green-700',
  update: 'bg-blue-100 text-blue-700',
  delete: 'bg-red-100 text-red-700',
  read: 'bg-gray-100 text-gray-600',
  login: 'bg-purple-100 text-purple-700',
  export: 'bg-orange-100 text-orange-700',
};

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  useEffect(() => {
    fetchLogs();
    const sub = supabase
      .channel('audit-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_logs' }, payload => {
        setLogs(l => [payload.new, ...l.slice(0, 199)]);
      })
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  const fetchLogs = async () => {
    const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200);
    setLogs(data || []);
    setLoading(false);
  };

  const filtered = logs.filter(l => {
    const matchSearch = !search || l.carer_email?.includes(search) || l.action?.includes(search) || l.entity_type?.includes(search);
    const matchAction = actionFilter === 'all' || l.action === actionFilter;
    return matchSearch && matchAction;
  });

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Audit Log" subtitle="Complete access and change history — NDIS compliance" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">

        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <p className="text-xs text-blue-700 dark:text-blue-400">
            All actions by all carers are logged here with timestamps. This log is tamper-evident and compliant with Australian Privacy Act 1988 APP 11 (Security of Personal Information).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by carer or action..." className="pl-3 h-8 w-56 text-xs" />
          </div>
          <select value={actionFilter} onChange={e => setActionFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-3 text-xs">
            <option value="all">All Actions</option>
            {Object.keys(ACTION_COLORS).map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <Badge variant="secondary" className="ml-auto text-xs">{filtered.length} records</Badge>
        </div>

        <Card className="border-border/50">
          <CardContent className="p-0">
            {loading ? (
              Array(10).fill(0).map((_, i) => (
                <div key={i} className="flex gap-3 px-5 py-3 border-b border-border/30">
                  <div className="h-4 bg-muted rounded animate-pulse w-full" />
                </div>
              ))
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">No audit logs found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30">
                      <th className="text-left px-5 py-3 font-medium text-muted-foreground">Timestamp</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">Action</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">Entity</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">Carer</th>
                      <th className="text-left px-3 py-3 font-medium text-muted-foreground">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((log, i) => (
                      <tr key={log.id || i} className="border-b border-border/20 last:border-0 hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3 text-muted-foreground whitespace-nowrap">
                          {log.created_at ? format(new Date(log.created_at), 'd MMM yyyy, HH:mm:ss') : '—'}
                        </td>
                        <td className="px-3 py-3">
                          <Badge className={`text-[9px] h-4 ${ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-600'}`}>{log.action}</Badge>
                        </td>
                        <td className="px-3 py-3 font-medium text-foreground">{log.entity_type || '—'}</td>
                        <td className="px-3 py-3 text-muted-foreground">{log.carer_email || 'System'}</td>
                        <td className="px-3 py-3 text-muted-foreground max-w-xs truncate">{log.details || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}