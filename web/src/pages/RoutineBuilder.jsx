import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, Plus, Clock, ChevronRight, Trash2, GripVertical, Zap } from 'lucide-react';

const TEMPLATES = [
  { name: 'Morning Routine', steps: [{ instruction: 'Wake up and stretch', emoji: '🌅' }, { instruction: 'Brush teeth', emoji: '🦷' }, { instruction: 'Get dressed', emoji: '👕' }, { instruction: 'Eat breakfast', emoji: '🍳' }], time_of_day: 'morning' },
  { name: 'Mealtime Communication', steps: [{ instruction: 'Say what you want to eat', emoji: '🍽️' }, { instruction: 'Ask for a drink', emoji: '💧' }, { instruction: 'Say thank you', emoji: '🙏' }], time_of_day: 'afternoon' },
  { name: 'Bedtime Routine', steps: [{ instruction: 'Have a shower', emoji: '🚿' }, { instruction: 'Brush teeth', emoji: '🦷' }, { instruction: 'Put on pyjamas', emoji: '🌙' }, { instruction: 'Story time', emoji: '📖' }], time_of_day: 'evening' },
  { name: 'Therapy Session Prep', steps: [{ instruction: 'Pack communication device', emoji: '📱' }, { instruction: 'Review today\'s goals', emoji: '🎯' }, { instruction: 'Travel to clinic', emoji: '🚗' }], time_of_day: 'morning' },
  { name: 'School Day', steps: [{ instruction: 'Pack school bag', emoji: '🎒' }, { instruction: 'Board the bus', emoji: '🚌' }, { instruction: 'Greet teacher', emoji: '👋' }, { instruction: 'Join class activity', emoji: '✏️' }], time_of_day: 'morning' },
];

export default function RoutineBuilder() {
  const [participants, setParticipants] = useState([]);
  const [selected, setSelected] = useState(null);
  const [routines, setRoutines] = useState([]);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [form, setForm] = useState({ name: '', time_of_day: 'morning', reminder_enabled: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchParticipants();
  }, []);

  useEffect(() => {
    if (!selected) return;
    fetchRoutines(selected.id);
    const sub = supabase
      .channel(`routines-${selected.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'routines', filter: `user_id=eq.${selected.id}` }, () => fetchRoutines(selected.id))
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, [selected]);

  useEffect(() => {
    if (selectedRoutine) fetchSteps(selectedRoutine.id);
  }, [selectedRoutine]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant').order('full_name');
    setParticipants(data || []);
    setLoading(false);
  };
  const fetchRoutines = async (userId) => {
    const { data } = await supabase.from('routines').select('*').eq('user_id', userId).order('created_at');
    setRoutines(data || []);
    setSelectedRoutine(data?.[0] || null);
  };
  const fetchSteps = async (routineId) => {
    const { data } = await supabase.from('routine_steps').select('*').eq('routine_id', routineId).order('order_index');
    setSteps(data || []);
  };

  const createRoutine = async () => {
    setSaving(true);
    const { data } = await supabase.from('routines').insert({ ...form, user_id: selected.id }).select().single();
    if (data) { setRoutines(r => [...r, data]); setSelectedRoutine(data); }
    setSaving(false);
    setShowAdd(false);
  };

  const applyTemplate = async (template) => {
    if (!selected) return;
    const { data: routine } = await supabase.from('routines').insert({ name: template.name, time_of_day: template.time_of_day, user_id: selected.id }).select().single();
    if (routine) {
      await supabase.from('routine_steps').insert(template.steps.map((s, i) => ({ ...s, routine_id: routine.id, order_index: i })));
      setRoutines(r => [...r, routine]);
      setSelectedRoutine(routine);
    }
    setShowTemplates(false);
  };

  const deleteStep = async (id) => {
    await supabase.from('routine_steps').delete().eq('id', id);
    setSteps(s => s.filter(step => step.id !== id));
  };

  const timeColor = (t) => ({ morning: 'bg-orange-100 text-orange-700', afternoon: 'bg-blue-100 text-blue-700', evening: 'bg-purple-100 text-purple-700', night: 'bg-gray-800 text-gray-200' }[t] || 'bg-gray-100 text-gray-600');

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Routine Builder" subtitle="Create and manage participant daily routines" />
      <div className="p-6 max-w-7xl mx-auto animate-fade-in">
        <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground">
          <Zap className="w-3 h-3 text-green-500" /> Changes sync instantly to participant's My Day screen
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Participants */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Participants</p>
            {participants.map(p => (
              <button key={p.id} onClick={() => setSelected(p)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${selected?.id === p.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground'}`}>
                <span>{p.full_name}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            ))}
          </div>

          {/* Routines */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Routines</p>
              <div className="flex gap-1">
                {selected && <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowTemplates(true)} title="Templates"><CalendarDays className="w-3.5 h-3.5" /></Button>}
                {selected && <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowAdd(true)}><Plus className="w-3.5 h-3.5" /></Button>}
              </div>
            </div>
            {routines.map(r => (
              <button key={r.id} onClick={() => setSelectedRoutine(r)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${selectedRoutine?.id === r.id ? 'bg-primary/10 text-primary border border-primary/20' : 'hover:bg-muted text-foreground'}`}>
                <p className="text-sm font-medium truncate">{r.name}</p>
                <Badge className={`text-[9px] h-4 mt-1 ${timeColor(r.time_of_day)}`}>{r.time_of_day}</Badge>
              </button>
            ))}
          </div>

          {/* Steps */}
          <div className="lg:col-span-2">
            {!selectedRoutine ? (
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-border rounded-xl text-muted-foreground text-center">
                <div>
                  <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Select a routine to view steps</p>
                  {selected && <Button size="sm" variant="outline" className="mt-3 text-xs h-7" onClick={() => setShowTemplates(true)}>Use a Template</Button>}
                </div>
              </div>
            ) : (
              <Card className="border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" />
                    {selectedRoutine.name}
                    <Badge className={`text-[10px] h-4 ${timeColor(selectedRoutine.time_of_day)}`}>{selectedRoutine.time_of_day}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {steps.map((step, i) => (
                    <div key={step.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 group">
                      <span className="text-xs font-bold text-muted-foreground w-5">{i + 1}</span>
                      <span className="text-xl">{step.emoji || '▶️'}</span>
                      <span className="flex-1 text-sm font-medium text-foreground">{step.instruction}</span>
                      <button onClick={() => deleteStep(step.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {steps.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground py-6">No steps added yet</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Templates Dialog */}
      <Dialog open={showTemplates} onOpenChange={setShowTemplates}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Routine Templates</DialogTitle></DialogHeader>
          <p className="text-xs text-muted-foreground">NDIS-aligned routine templates. Apply instantly to any participant.</p>
          <div className="space-y-2 mt-2">
            {TEMPLATES.map(t => (
              <div key={t.name} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.steps.length} steps · {t.time_of_day}</p>
                </div>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => applyTemplate(t)}>Apply</Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Routine Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>New Routine</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium block mb-1">Routine Name</label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Morning Routine" className="h-9" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Time of Day</label>
              <select value={form.time_of_day} onChange={e => setForm(f => ({ ...f, time_of_day: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                {['morning', 'afternoon', 'evening', 'night'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={createRoutine} disabled={saving || !form.name}>{saving ? 'Creating...' : 'Create'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}