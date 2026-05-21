import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Target, Plus, Pencil, CheckCircle2, Circle, Save, X, Users } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

// Table: ndis_goals (was incorrectly 'goals')
// Column: user_id (was incorrectly 'participant_id')

const GOAL_CATEGORIES = [
  'Communication', 'Social Skills', 'Daily Living', 'Community Participation',
  'Employment', 'Education', 'Health & Wellbeing', 'Self-Determination',
];

export default function VocaGoals() {
  const { user } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({
    title: '', description: '', category: 'Communication',
    target_date: '', progress: 0,
  });

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name, display_name')
      .or('user_type.eq.participant,role.eq.participant')
      .then(({ data }) => {
        setParticipants(data || []);
        if (data?.length) setSelectedPart(data[0].id);
      });
  }, []);

  useEffect(() => { if (selectedPart) fetchGoals(); }, [selectedPart]);

  async function fetchGoals() {
    setLoading(true);
    const { data } = await supabase
      .from('ndis_goals')
      .select('*')
      .eq('user_id', selectedPart)
      .order('created_at', { ascending: false });
    setGoals(data || []);
    setLoading(false);
  }

  async function saveGoal() {
    if (!form.title.trim()) return;
    if (editingGoal?.id) {
      await supabase
        .from('ndis_goals')
        .update({ ...form, updated_at: new Date().toISOString() })
        .eq('id', editingGoal.id);
    } else {
      await supabase
        .from('ndis_goals')
        .insert({ user_id: selectedPart, ...form, status: 'active' });
    }
    await logAction({
      action: editingGoal?.id ? 'UPDATE_GOAL' : 'CREATE_GOAL',
      entity: 'ndis_goals',
      participantId: selectedPart,
      carerId: user?.id,
      carerEmail: user?.email,
    });
    setEditingGoal(null);
    setForm({ title: '', description: '', category: 'Communication', target_date: '', progress: 0 });
    fetchGoals();
  }

  async function toggleGoalStatus(goal) {
    const newStatus = goal.status === 'achieved' ? 'active' : 'achieved';
    await supabase.from('ndis_goals').update({ status: newStatus }).eq('id', goal.id);
    setGoals(prev => prev.map(g => g.id === goal.id ? { ...g, status: newStatus } : g));
  }

  function startEdit(goal) {
    setEditingGoal(goal);
    setForm({
      title: goal.title,
      description: goal.description || '',
      category: goal.category || 'Communication',
      target_date: goal.target_date?.split('T')[0] || '',
      progress: goal.progress || 0,
    });
  }

  const statusGroups = {
    active:   goals.filter(g => g.status === 'active'),
    achieved: goals.filter(g => g.status === 'achieved'),
  };

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in">
        <PageHeader
          icon={Target}
          title="Goal Tracker"
          subtitle="Track communication goals aligned with each participant's NDIS plan"
          actions={
            <div className="flex gap-2 items-center">
              <IOSSelect
                icon={Users}
                value={selectedPart}
                onChange={e => setSelectedPart(e.target.value)}
                options={participants.map(p => ({ value: p.id, label: p.full_name || p.display_name }))}
                className="min-w-[180px]"
              />
              <Button
                size="sm"
                className="gap-1.5 h-9"
                onClick={() => {
                  setEditingGoal({});
                  setForm({ title: '', description: '', category: 'Communication', target_date: '', progress: 0 });
                }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Goal
              </Button>
            </div>
          }
        />

        {goals.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 mb-5 ios-stagger">
            <div className="card-cl ios-press p-3.5 text-center">
              <p className="text-[22px] font-bold text-foreground tabular tracking-[-0.014em]">{goals.length}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Total</p>
            </div>
            <div className="card-cl ios-press p-3.5 text-center">
              <p className="text-[22px] font-bold text-success tabular tracking-[-0.014em]">{statusGroups.achieved.length}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Achieved</p>
            </div>
            <div className="card-cl ios-press p-3.5 text-center">
              <p className="text-[22px] font-bold text-primary tabular tracking-[-0.014em]">{statusGroups.active.length}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">In Progress</p>
            </div>
          </div>
        )}

        {/* Modal — iOS sheet */}
        {editingGoal !== null && (
          <div className="modal-overlay" onClick={() => setEditingGoal(null)}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="ios-title-1 text-foreground">{editingGoal.id ? 'Edit Goal' : 'New Goal'}</h3>
                <button onClick={() => setEditingGoal(null)} className="ios-press text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-accent">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Goal Title *</label>
                  <Input
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Use 20+ unique symbols per day"
                    className="h-9 rounded-xl"
                  />
                </div>
                <IOSSelect
                  label="Category"
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  options={GOAL_CATEGORIES.map(c => ({ value: c, label: c }))}
                />
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Describe the goal and NDIS alignment…"
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-card text-foreground text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Target Date</label>
                    <Input
                      type="date"
                      value={form.target_date}
                      onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))}
                      className="h-9 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-foreground mb-1.5 block">
                      Progress · <span className="font-mono text-primary">{form.progress}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={form.progress}
                      onChange={e => setForm(f => ({ ...f, progress: parseInt(e.target.value) }))}
                      className="w-full mt-3 accent-primary"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-5">
                <Button variant="outline" size="sm" onClick={() => setEditingGoal(null)} className="h-9">Cancel</Button>
                <Button size="sm" onClick={saveGoal} className="gap-1.5 h-9">
                  <Save className="w-3.5 h-3.5" /> Save Goal
                </Button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : goals.length === 0 ? (
          <div className="card-cl py-16 text-center">
            <Target className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-semibold text-foreground text-sm">No goals set</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Create goals aligned with this participant's NDIS plan.</p>
            <Button
              size="sm"
              onClick={() => {
                setEditingGoal({});
                setForm({ title: '', description: '', category: 'Communication', target_date: '', progress: 0 });
              }}
              className="gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add First Goal
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {[['active', 'Active Goals'], ['achieved', 'Achieved Goals']].map(([status, label]) => (
              statusGroups[status].length > 0 && (
                <div key={status}>
                  <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3">
                    {label} <span className="text-foreground font-mono">({statusGroups[status].length})</span>
                  </h2>
                  <div className="space-y-2.5">
                    {statusGroups[status].map(goal => (
                      <div key={goal.id} className={`card-cl p-4 ${goal.status === 'achieved' ? 'opacity-70' : ''}`}>
                        <div className="flex items-start gap-3">
                          <button onClick={() => toggleGoalStatus(goal)} className="mt-0.5 shrink-0">
                            {goal.status === 'achieved'
                              ? <CheckCircle2 className="w-5 h-5 text-success" />
                              : <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />
                            }
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className={`font-semibold text-sm ${goal.status === 'achieved' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                  {goal.title}
                                </h3>
                                <div className="flex flex-wrap gap-1.5 mt-1.5">
                                  <Badge variant="outline" className="text-[10px] font-semibold">{goal.category}</Badge>
                                  {goal.target_date && (
                                    <span className="text-[10px] font-mono text-muted-foreground self-center">
                                      Due {new Date(goal.target_date).toLocaleDateString('en-AU')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button onClick={() => startEdit(goal)} className="text-muted-foreground/60 hover:text-primary transition-colors shrink-0">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {goal.description && (
                              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{goal.description}</p>
                            )}
                            {goal.progress > 0 && (
                              <div className="mt-3">
                                <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                                  <span>Progress</span>
                                  <span className="text-foreground font-mono">{goal.progress}%</span>
                                </div>
                                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-700 ${goal.status === 'achieved' ? 'bg-success' : 'bg-primary'}`}
                                    style={{ width: `${goal.progress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
