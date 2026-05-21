import { useState } from 'react';
import { Button } from '@/components/ui/button';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

const SEVERITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];
const BEHAVIOUR_TYPES = ['Aggression – verbal', 'Aggression – physical', 'Self-injurious behaviour', 'Property damage', 'Elopement', 'Refusal', 'Meltdown / shutdown', 'Other'];

export default function BehaviourIncidentForm({ participant, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date_time: new Date().toISOString().slice(0, 16),
    location: '',
    behaviour_type: '',
    severity: 'Medium',
    description: '',
    trigger: '',
    staff_response: '',
    outcome: '',
    reported_to: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.description) { toast.error('Please add a description.'); return; }
    setSaving(true);
    const { error } = await supabase.from('participant_doc_entries').insert({
      participant_id: participant?.id,
      doc_type: 'behaviour_incident',
      data: form,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save.'); return; }
    toast.success('Behaviour incident saved.');
    onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date & Time">
          <input type="datetime-local" value={form.date_time} onChange={e => set('date_time', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Location">
          <input placeholder="e.g. Day program" value={form.location} onChange={e => set('location', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Behaviour Type">
          <select value={form.behaviour_type} onChange={e => set('behaviour_type', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {BEHAVIOUR_TYPES.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Severity">
          <select value={form.severity} onChange={e => set('severity', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Description of Incident *">
        <textarea rows={3} placeholder="Describe what happened…" value={form.description} onChange={e => set('description', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Trigger / Antecedent">
        <input placeholder="What preceded the incident?" value={form.trigger} onChange={e => set('trigger', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Staff Response">
        <textarea rows={2} placeholder="How did staff respond?" value={form.staff_response} onChange={e => set('staff_response', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Outcome">
        <input placeholder="How was it resolved?" value={form.outcome} onChange={e => set('outcome', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Reported To">
        <input placeholder="e.g. Supervisor, NDIS" value={form.reported_to} onChange={e => set('reported_to', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Button onClick={handleSave} disabled={saving} className="w-full h-11 mt-1">
        {saving ? 'Saving…' : 'Save Report'}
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