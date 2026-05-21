import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, MessageSquare, CalendarDays, AlertTriangle, Activity, TrendingUp, Heart, Clock, ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ participants: 0, communications: 0, routines: 0, incidents: 0 });
  const [recentComms, setRecentComms] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();

    // Real-time subscription for emergency alerts
    const sub = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'communication_logs' }, payload => {
        if (payload.new?.type === 'emergency') {
          setAlerts(a => [{ ...payload.new, isNew: true }, ...a.slice(0, 4)]);
        }
        setRecentComms(c => [payload.new, ...c.slice(0, 9)]);
      })
      .subscribe();

    return () => supabase.removeChannel(sub);
  }, []);

  const fetchDashboard = async () => {
    const [{ count: pCount }, { count: cCount }, { count: rCount }, { data: comms }] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'participant'),
      supabase.from('communication_logs').select('*', { count: 'exact', head: true }),
      supabase.from('routines').select('*', { count: 'exact', head: true }),
      supabase.from('communication_logs').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(8),
    ]);
    setStats({ participants: pCount || 0, communications: cCount || 0, routines: rCount || 0, incidents: 0 });
    setRecentComms(comms || []);
    setLoading(false);
  };

  const greet = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const statCards = [
    { label: 'Participants', value: stats.participants, IconComp: Users, color: 'text-primary', bg: 'bg-primary/10', link: '/participants' },
    { label: 'Communications Today', value: stats.communications, IconComp: MessageSquare, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-950/30', link: '/communication-log' },
    { label: 'Active Routines', value: stats.routines, IconComp: CalendarDays, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-950/30', link: '/routines' },
    { label: 'Open Incidents', value: stats.incidents, IconComp: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-950/30', link: '/incidents' },
  ];

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title={`${greet()}, ${profile?.full_name?.split(' ')[0] || 'Carer'}`} subtitle={format(new Date(), "EEEE, d MMMM yyyy")} />
      <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">

        {/* Emergency Alert Banner */}
        {alerts.length > 0 && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
            <Heart className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5 animate-pulse-soft" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">Emergency Alert — Participant tapped emergency phrase</p>
              <p className="text-xs text-red-600/80 dark:text-red-400/70 mt-0.5">{alerts[0]?.content || 'HELP'} — Immediate attention required</p>
            </div>
            <Link to="/emergency">
              <Button size="sm" variant="destructive" className="text-xs h-7">View</Button>
            </Link>
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map(({ label, value, IconComp, color, bg, link }) => (
            <Link key={label} to={link}>
              <Card className="card-hover cursor-pointer border-border/50">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">{label}</p>
                      <p className="text-3xl font-bold text-foreground mt-1">
                        {loading ? <span className="block w-8 h-8 bg-muted rounded animate-pulse" /> : value}
                      </p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
                      <IconComp className={`w-5 h-5 ${color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Communication Feed */}
          <div className="lg:col-span-2">
            <Card className="border-border/50">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  Live Communication Feed
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse-soft" />
                </CardTitle>
                <Link to="/communication-log"><Button variant="ghost" size="sm" className="text-xs h-7 gap-1">View All <ArrowRight className="w-3 h-3" /></Button></Link>
              </CardHeader>
              <CardContent className="p-0">
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-5 py-3 border-b border-border/30 last:border-0">
                      <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
                        <div className="h-2.5 bg-muted rounded animate-pulse w-1/2" />
                      </div>
                    </div>
                  ))
                ) : recentComms.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No communications yet today</p>
                  </div>
                ) : (
                  recentComms.map((comm, i) => (
                    <div key={comm.id || i} className="flex items-start gap-3 px-5 py-3 border-b border-border/30 last:border-0 hover:bg-muted/30 transition-colors">
                      <div className="w-8 h-8 rounded-full ndis-gradient flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {comm.profiles?.full_name?.charAt(0) || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{comm.content || comm.phrase || 'Symbol tap'}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {comm.profiles?.full_name || 'Participant'} · {comm.created_at ? format(new Date(comm.created_at), 'HH:mm') : '—'}
                        </p>
                      </div>
                      {comm.type === 'emergency' && (
                        <Badge variant="destructive" className="text-[10px] h-5">EMERGENCY</Badge>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions + Today */}
          <div className="space-y-4">
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { label: 'Add Participant', IconComp: Users, path: '/participants', color: 'bg-primary/10 text-primary' },
                  { label: 'Create Routine', IconComp: CalendarDays, path: '/routines', color: 'bg-purple-100 text-purple-600 dark:bg-purple-950/30' },
                  { label: 'Edit Boards', IconComp: Activity, path: '/boards', color: 'bg-green-100 text-green-600 dark:bg-green-950/30' },
                  { label: 'File Incident', IconComp: AlertTriangle, path: '/incidents', color: 'bg-orange-100 text-orange-600 dark:bg-orange-950/30' },
                ].map(({ label, IconComp, path, color }) => (
                  <Link key={label} to={path}>
                    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group">
                      <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium text-foreground">{label}</span>
                      <ArrowRight className="w-3 h-3 ml-auto text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Today's Schedule
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground text-center py-4">Connect your calendar to see today's participant routines</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}