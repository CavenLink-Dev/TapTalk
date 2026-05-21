import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Plus, Pencil, Trash2, Save, X, Zap, ChevronDown
} from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

const TEMPLATES = [
  { name: 'Morning Routine', emoji: '☀', time_of_day: 'morning', steps: [
    { instruction: 'Wake up and stretch', emoji: '◐', order: 1 },
    { instruction: 'Brush teeth', emoji: '◇', order: 2 },
    { instruction: 'Get dressed', emoji: '◈', order: 3 },
    { instruction: 'Eat breakfast', emoji: '◉', order: 4 },
  ]},
  { name: 'Medication Time', emoji: '◆', time_of_day: 'morning', steps: [
    { instruction: 'Check medication list', emoji: '◇', order: 1 },
    { instruction: 'Take medications with water', emoji: '◆', order: 2 },
    { instruction: 'Record on chart', emoji: '✓', order: 3 },
  ]},
  { name: 'Calm Down Routine', emoji: '◐', time_of_day: 'any', steps: [
    { instruction: 'Take 3 deep breaths', emoji: '◯', order: 1 },
    { instruction: 'Find a quiet spot', emoji: '◇', order: 2 },
    { instruction: 'Use calm-down tools', emoji: '◈', order: 3 },
    { instruction: 'Talk about feelings', emoji: '◆', order: 4 },
  ]},
  { name: 'Bedtime Routine', emoji: '◑', time_of_day: 'evening', steps: [
    { instruction: 'Brush teeth', emoji: '◇', order: 1 },
    { instruction: 'Change into pyjamas', emoji: '◈', order: 2 },
    { instruction: 'Read or quiet activity', emoji: '◆', order: 3 },
    { instruction: 'Lights out', emoji: '◯', order: 4 },
  ]},
  { name: 'Community Outing', emoji: '◉', time_of_day: 'any', steps: [
    { instruction: 'Pack bag with essentials', emoji: '◇', order: 1 },
    { instruction: 'Check communication device is charged', emoji: '◆', order: 2 },
    { instruction: 'Travel safely', emoji: '◈', order: 3 },
    { instruction: 'Arrive and check in', emoji: '◉', order: 4 },
  ]},
];

const TIME_COLORS = {
  morning: 'bg-warning/10 text-warning border-warning/30',
  afternoon: 'bg-primary/10 text-primary border-primary/30',
  evening: 'bg-accent text-foreground border-border',
  any: 'bg-muted text-muted-foreground border-border',
};

function RoutineCard({ routine, selected, onClick, onDelete }) {
  return (
    <div
      onClick={onClick}
      className={`ios-press p-3 rounded-xl border cursor-pointer
        ${selected ? 'border-primary bg-primary/8 shadow-[0_2px_8px_hsl(var(--primary)/0.12)]' : 'border-border bg-card hover:border-primary/40'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xl shrink-0">{routine.emoji || '◆'}</span>
          <div className="min-w-0">
            <p className="font-semibold text-foreground text-[13px] truncate">{routine.name}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="outline" className={`text-[10px] font-semibold ${TIME_COLORS[routine.time_of_day] || TIME_COLORS.any}`}>
                {routine.time_of_day || 'Any'}
              </Badge>
              {routine.is_active && (
                <Badge variant="outline" className="text-[10px] gap-1 bg-success/10 text-success border-success/30 font-semibold">
                  <span className="w-1 h-1 rounded-full bg-success" />
                  Active
                </Badge>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(routine.id); }}
          className="text-muted-foreground/60 hover:text-destructive transition-colors shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function VocaRoutineBuilder() {
  const { user } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [routines, setRoutines] = useState([]);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [steps, setSteps] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ name: '', emoji: '◆', time_of_day: 'morning', description: '' });
  const [showTemplates, setShowTemplates] = useState(false);
  const [newStep, setNewStep] = useState({ instruction: '', emoji: '' });

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, display_name').eq('user_type', 'participant')
      .then(({ data }) => { setParticipants(data || []); if (data?.length) setSelectedPart(data[0].id); });
  }, []);

  useEffect(() => {
    if (!selectedPart) return;
    fetchRoutines();
    const ch = supabase.channel(`routines-${selectedPart}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'routines' }, fetchRoutines)
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [selectedPart]);

  async function fetchRoutines() {
    const { data } = await supabase.from('routines').select('*')
      .eq('user_id', selectedPart).order('created_at');
    setRoutines(data || []);
  }

  async function selectRoutine(r) {
    setSelectedRoutine(r);
    setFormData({ name: r.name, emoji: r.emoji || '◆', time_of_day: r.time_of_day || 'morning', description: r.description || '' });
    const { data } = await supabase.from('routine_steps').select('*').eq('routine_id', r.id).order('order');
    setSteps(data || []);
  }

  async function saveRoutine() {
    if (!formData.name.trim()) return;
    if (selectedRoutine) {
      await supabase.from('routines').update({ ...formData, updated_at: new Date().toISOString() }).eq('id', selectedRoutine.id);
      await logAction({ action: 'UPDATE_ROUTINE', entity: 'routines', entityId: selectedRoutine.id, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
    } else {
      const { data } = await supabase.from('routines').insert({
        user_id: selectedPart, ...formData, is_active: true, created_at: new Date().toISOString()
      }).select().single();
      if (data) { setSelectedRoutine(data); setSteps([]); }
      await logAction({ action: 'CREATE_ROUTINE', entity: 'routines', entityId: selectedPart, participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
    }
    setEditMode(false);
    fetchRoutines();
  }

  async function deleteRoutine(id) {
    if (!window.confirm('Delete this routine? This cannot be undone.')) return;
    await supabase.from('routine_steps').delete().eq('routine_id', id);
    await supabase.from('routines').delete().eq('id', id);
    setSelectedRoutine(null); setSteps([]);
    fetchRoutines();
  }

  async function addStep() {
    if (!newStep.instruction.trim() || !selectedRoutine) return;
    await supabase.from('routine_steps').insert({
      routine_id: selectedRoutine.id, instruction: newStep.instruction, emoji: newStep.emoji,
      order: steps.length + 1, created_at: new Date().toISOString(),
    });
    const { data } = await supabase.from('routine_steps').select('*').eq('routine_id', selectedRoutine.id).order('order');
    setSteps(data || []);
    setNewStep({ instruction: '', emoji: '' });
  }

  async function deleteStep(stepId) {
    await supabase.from('routine_steps').delete().eq('id', stepId);
    setSteps(prev => prev.filter(s => s.id !== stepId));
  }

  async function applyTemplate(tmpl) {
    const { data: r } = await supabase.from('routines').insert({
      user_id: selectedPart, name: tmpl.name, emoji: tmpl.emoji,
      time_of_day: tmpl.time_of_day, is_active: true, created_at: new Date().toISOString(),
    }).select().single();
    if (r) {
      await supabase.from('routine_steps').insert(tmpl.steps.map(s => ({ ...s, routine_id: r.id, created_at: new Date().toISOString() })));
      fetchRoutines();
      selectRoutine(r);
      setShowTemplates(false);
    }
  }

  return (
    <Layout>
      <div className="flex h-full overflow-hidden">
        {/* Routines list */}
        <div className="w-72 bg-card border-r border-border flex flex-col shrink-0">
          <div className="p-3 border-b border-border">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-1.5">Routines</p>
            <div className="relative">
              <select
                value={selectedPart}
                onChange={e => setSelectedPart(e.target.value)}
                className="ios-press w-full pr-7 pl-0 text-[13px] font-semibold text-foreground bg-transparent border-0 appearance-none focus:outline-none focus:ring-0 cursor-pointer"
              >
                {participants.map(p => <option key={p.id} value={p.id}>{p.full_name || p.display_name}</option>)}
              </select>
              <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div className="p-2 border-b border-border flex gap-1.5">
            <Button
              size="sm"
              className="flex-1 gap-1 h-9 text-xs"
              onClick={() => { setSelectedRoutine(null); setSteps([]); setFormData({ name: '', emoji: '◆', time_of_day: 'morning', description: '' }); setEditMode(true); }}
            >
              <Plus className="w-3.5 h-3.5" /> New
            </Button>
            <Button size="sm" variant="outline" className="flex-1 gap-1 h-9 text-xs" onClick={() => setShowTemplates(v => !v)}>
              Templates
            </Button>
          </div>

          {showTemplates && (
            <div className="border-b border-border p-2 space-y-1 bg-card-elevated">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 px-1.5">NDIS Templates</p>
              {TEMPLATES.map(tmpl => (
                <button
                  key={tmpl.name}
                  onClick={() => applyTemplate(tmpl)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-accent transition-colors text-left"
                >
                  <span>{tmpl.emoji}</span>
                  <span className="font-semibold text-foreground">{tmpl.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {routines.map(r => (
              <RoutineCard
                key={r.id}
                routine={r}
                selected={selectedRoutine?.id === r.id}
                onClick={() => { selectRoutine(r); setEditMode(false); }}
                onDelete={deleteRoutine}
              />
            ))}
            {routines.length === 0 && (
              <p className="text-center text-xs text-muted-foreground py-8">No routines yet.<br />Create one or use a template.</p>
            )}
          </div>
        </div>

        {/* Routine editor */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selectedRoutine && !editMode ? (
            <div className="flex items-center justify-center h-full text-center">
              <div>
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-base font-semibold text-foreground">Select or create a routine</h3>
                <p className="text-muted-foreground text-sm mt-1">Choose from the left or apply a template to get started.</p>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl">
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{formData.emoji}</span>
                  <div>
                    <h2 className="text-xl font-bold text-foreground tracking-tight">{editMode ? 'Edit Routine' : formData.name}</h2>
                    {!editMode && (
                      <Badge variant="outline" className="text-[10px] mt-1 gap-1 bg-success/5 border-success/30 text-success font-semibold">
                        <Zap className="w-2.5 h-2.5" /> Syncs live to participant
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!editMode && (
                    <Button variant="outline" size="sm" onClick={() => setEditMode(true)} className="gap-1.5 h-8">
                      <Pencil className="w-3 h-3" /> Edit
                    </Button>
                  )}
                  {editMode && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setEditMode(false)} className="h-8">Cancel</Button>
                      <Button size="sm" onClick={saveRoutine} className="gap-1.5 h-8"><Save className="w-3 h-3" /> Save</Button>
                    </>
                  )}
                </div>
              </div>

              {editMode && (
                <div className="card-cl p-4 mb-5 space-y-3.5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1.5 block">Routine Name</label>
                      <Input value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Morning Routine" className="h-9" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1.5 block">Symbol</label>
                      <Input value={formData.emoji} onChange={e => setFormData(f => ({ ...f, emoji: e.target.value }))} placeholder="◆" className="h-9" />
                    </div>
                  </div>
                  <IOSSelect
                    label="Time of Day"
                    value={formData.time_of_day}
                    onChange={e => setFormData(f => ({ ...f, time_of_day: e.target.value }))}
                    options={['morning', 'afternoon', 'evening', 'any'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
                  />
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 block">Description (optional)</label>
                    <Input value={formData.description} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} placeholder="Brief notes for carers" className="h-9" />
                  </div>
                </div>
              )}

              {selectedRoutine && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">
                      Steps ({steps.length})
                    </h3>
                  </div>
                  <div className="space-y-1.5 mb-4 ios-stagger">
                    {steps.map((step, i) => (
                      <div key={step.id} className="ios-press flex items-center gap-3 px-3.5 py-2.5 card-cl">
                        <span className="text-muted-foreground text-[11px] font-mono font-bold w-5 text-center shrink-0">{i + 1}</span>
                        <span className="text-lg shrink-0">{step.emoji || '◆'}</span>
                        <p className="flex-1 text-[13px] text-foreground">{step.instruction}</p>
                        <button
                          onClick={() => deleteStep(step.id)}
                          className="text-muted-foreground/60 hover:text-destructive transition-colors shrink-0 p-1.5 rounded-lg hover:bg-destructive/10"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {steps.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-4">No steps yet. Add some below.</p>
                    )}
                  </div>

                  <div className="flex gap-2 items-center p-2.5 bg-card-elevated rounded-xl border border-border">
                    <Input
                      value={newStep.emoji}
                      onChange={e => setNewStep(s => ({ ...s, emoji: e.target.value }))}
                      placeholder="◆"
                      className="w-12 h-9 text-center rounded-lg text-lg"
                    />
                    <Input
                      value={newStep.instruction}
                      onChange={e => setNewStep(s => ({ ...s, instruction: e.target.value }))}
                      placeholder="Add a step instruction…"
                      className="flex-1 h-9 rounded-lg"
                      onKeyDown={e => e.key === 'Enter' && addStep()}
                    />
                    <Button onClick={addStep} className="gap-1.5 shrink-0 h-9">
                      <Plus className="w-3.5 h-3.5" /> Add
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}