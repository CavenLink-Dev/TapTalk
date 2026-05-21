import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Target, Plus, TrendingUp, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const STATUS_CONFIG = {
  not_started: { label: 'Not Started', color: 'bg-gray-100 text-gray-600', icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-blue-100 text-blue-700', icon: TrendingUp },
  achieved: { label: 'Achieved', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  needs_review: { label: 'Needs Review', color: 'bg-orange-100 text-orange-700', icon: AlertCircle },
};

export default function GoalTracker() {
  const [participants, setParticipants] = useState([]);
  const [selectedP, setSelectedP] = useState(null);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', target_date: '', ndis_support_area: '', status: 'not_started', progress: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchParticipants(); }, []);
  useEffect(() => { if (selectedP) fetchGoals(selectedP.id); }, [selectedP]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant');
    setParticipants(data || []);
    if (data?.length) setSelectedP(data[0]);
    setLoading(false);
  };

  const fetchGoals = async (pid) => {
    const { data } = await supabase.from('communication_goals').select('*').eq('participant_id', pid).order('created_at', { ascending: false });
    setGoals(data || []);
  };

  const saveGoal = async () => {
    setSaving(true);
    await supabase.from('communication_goals').insert({ ...form, participant_id: selectedP.id });
    setSaving(false);
    setShowAdd(false);
    fetchGoals(selectedP.id);
  };

  const updateProgress = async (id, progress) => {
    await supabase.from('communication_goals').update({ progress, status: progress >= 100 ? 'achieved' : 'in_progress' }).eq('id', id);
    setGoals(g => g.map(goal => goal.id === id ? { ...goal, progress, status: progress >= 100 ? 'achieved' : 'in_progress' } : goal));
  };

  const NDIS_AREAS = ['Daily Activities', 'Social & Community', 'Education & Employment', 'Health & Wellbeing', 'Communication', 'Relationships', 'Home & Living', 'Lifelong Learning', 'Choice & Control'];

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Goal Tracker" subtitle="Track NDIS communication goals and progress" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-muted-foreground">Participant:</label>
            <select value={selectedP?.id || ''} onChange={e => setSelectedP(participants.find(p => p.id === e.target.value))} className="h-8 rounded-md border border-input bg-background px-3 text-sm">
              {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setShowAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Goal
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(STATUS_CONFIG).map(([status, { label, color, icon: Icon }]) => (
            <div key={status} className="bg-card border border-border/50 rounded-xl p-4 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg ${color.replace('text-', 'text-').split(' ')[0]} bg-opacity-20 flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${color.split(' ')[1]}`} />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">{label}</p>
                <p className="text-xl font-bold text-foreground">{goals.filter(g => g.status === status).length}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Goals */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array(4).fill(0).map((_, i) => <div key={i} className="h-40 bg-card border border-border/50 rounded-xl animate-pulse" />)}
          </div>
        ) : goals.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed border-border rounded-xl text-muted-foreground">
            <Target className="w-12 h-12 mx-auto mb-2 opacity-20" />
            <p className="text-sm">No goals set yet</p>
            <Button size="sm" variant="outline" className="mt-3 text-xs h-7" onClick={() => setShowAdd(true)}>Add First Goal</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map(goal => {
              const status = STATUS_CONFIG[goal.status] || STATUS_CONFIG.not_started;
              const Icon = status.icon;
              return (
                <Card key={goal.id} className="border-border/50 card-hover">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0 pr-3">
                        <p className="font-semibold text-sm text-foreground">{goal.title}</p>
                        {goal.ndis_support_area && (
                          <p className="text-xs text-muted-foreground mt-0.5">{goal.ndis_support_area}</p>
                        )}
                      </div>
                      <Badge className={`${status.color} text-[10px] h-5 flex items-center gap-1 flex-shrink-0`}>
                        <Icon className="w-2.5 h-2.5" />{status.label}
                      </Badge>
                    </div>
                    {goal.description && <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{goal.description}</p>}

                    {/* Progress bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium text-foreground">{goal.progress || 0}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${goal.progress || 0}%` }} />
                      </div>
                      <input type="range" min={0} max={100} value={goal.progress || 0} onChange={e => updateProgress(goal.id, Number(e.target.value))} className="w-full accent-primary" />
                    </div>

                    {goal.target_date && (
                      <p className="text-[10px] text-muted-foreground mt-2">Target: {format(new Date(goal.target_date), 'd MMM yyyy')}</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Communication Goal</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium block mb-1">Goal Title</label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Use 3-word sentences independently" className="h-9" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the goal and how it will be measured..." className="w-full h-20 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">NDIS Support Area</label>
                <select value={form.ndis_support_area} onChange={e => setForm(f => ({ ...f, ndis_support_area: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select area...</option>
                  {NDIS_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Target Date</label>
                <Input type="date" value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} className="h-9 text-sm" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={saveGoal} disabled={saving || !form.title}>
                {saving ? 'Saving...' : 'Add Goal'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}