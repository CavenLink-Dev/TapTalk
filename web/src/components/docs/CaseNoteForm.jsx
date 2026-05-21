import { useState } from 'react';
import { Button } from '@/components/ui/button';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

const SESSION_TYPES = ['Support session', 'Therapy session', 'Community access', 'Personal care', 'Transport', 'Phone / video call', 'Other'];
const MOOD_OPTIONS = ['Happy', 'Calm', 'Anxious', 'Upset', 'Fatigued', 'Engaged', 'Withdrawn'];

export default function CaseNoteForm({ participant, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    session_type: '',
    participant_mood: '',
    summary: '',
    goals_addressed: '',
    strategies_used: '',
    next_steps: '',
    staff_name: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.summary) { toast.error('Please add a session summary.'); return; }
    setSaving(true);
    const { error } = await supabase.from('participant_doc_entries').insert({
      participant_id: participant?.id,
      doc_type: 'case_note',
      data: form,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save.'); return; }
    toast.success('Case note saved.');
    onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Session Type">
          <select value={form.session_type} onChange={e => set('session_type', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {SESSION_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Participant Mood">
          <select value={form.participant_mood} onChange={e => set('participant_mood', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {MOOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Staff Name">
          <input placeholder="Your name" value={form.staff_name} onChange={e => set('staff_name', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
      </div>
      <Field label="Session Summary *">
        <textarea rows={3} placeholder="Describe what occurred during the session…" value={form.summary} onChange={e => set('summary', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="NDIS Goals Addressed">
        <input placeholder="Which goals were worked on?" value={form.goals_addressed} onChange={e => set('goals_addressed', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Strategies / Supports Used">
        <textarea rows={2} placeholder="Strategies or equipment used…" value={form.strategies_used} onChange={e => set('strategies_used', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Next Steps / Follow-up">
        <input placeholder="Actions for next session…" value={form.next_steps} onChange={e => set('next_steps', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Button onClick={handleSave} disabled={saving} className="w-full h-11 mt-1">
        {saving ? 'Saving…' : 'Save Case Note'}
      </Button>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">{label}</label>
      {children}
    </div>
  );
}