import { useState } from 'react';
import { Button } from '@/components/ui/button';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

export default function ABCReportForm({ participant, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date_time: new Date().toISOString().slice(0, 16),
    setting: '',
    antecedent: '',
    behaviour: '',
    consequence: '',
    staff_present: '',
    notes: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.antecedent || !form.behaviour || !form.consequence) {
      toast.error('Please complete the A, B, and C fields.'); return;
    }
    setSaving(true);
    const { error } = await supabase.from('participant_doc_entries').insert({
      participant_id: participant?.id,
      doc_type: 'abc_report',
      data: form,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save.'); return; }
    toast.success('ABC report saved.');
    onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date & Time">
          <input type="datetime-local" value={form.date_time} onChange={e => set('date_time', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Setting / Environment">
          <input placeholder="e.g. Home, school" value={form.setting} onChange={e => set('setting', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
      </div>

      {/* ABC callout */}
      <div className="bg-warning/8 border border-warning/20 rounded-xl px-3 py-2">
        <p className="text-[11px] text-warning font-semibold">A → B → C: Document each stage clearly to identify behavioural patterns.</p>
      </div>

      <Field label="A — Antecedent (What happened before?) *">
        <textarea rows={2} placeholder="Describe the trigger or situation before the behaviour…" value={form.antecedent} onChange={e => set('antecedent', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="B — Behaviour (What did the participant do?) *">
        <textarea rows={2} placeholder="Describe the observable behaviour…" value={form.behaviour} onChange={e => set('behaviour', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="C — Consequence (What happened after?) *">
        <textarea rows={2} placeholder="Describe the response and outcome…" value={form.consequence} onChange={e => set('consequence', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Staff Present">
        <input placeholder="Name(s) of staff" value={form.staff_present} onChange={e => set('staff_present', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Additional Notes">
        <textarea rows={2} placeholder="Any other relevant observations…" value={form.notes} onChange={e => set('notes', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Button onClick={handleSave} disabled={saving} className="w-full h-11 mt-1">
        {saving ? 'Saving…' : 'Save ABC Report'}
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