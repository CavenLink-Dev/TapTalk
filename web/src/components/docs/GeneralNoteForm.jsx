import { useState } from 'react';
import { Button } from '@/components/ui/button';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

export default function GeneralNoteForm({ participant, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    subject: '',
    note: '',
    staff_name: '',
    follow_up_required: 'No',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.note) { toast.error('Please enter a note.'); return; }
    setSaving(true);
    const { error } = await supabase.from('participant_doc_entries').insert({
      participant_id: participant?.id,
      doc_type: 'general_note',
      data: form,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save.'); return; }
    toast.success('Note saved.');
    onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Staff Name">
          <input placeholder="Your name" value={form.staff_name} onChange={e => set('staff_name', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
      </div>
      <Field label="Subject">
        <input placeholder="Brief subject or topic…" value={form.subject} onChange={e => set('subject', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Note *">
        <textarea rows={5} placeholder="Write your note here…" value={form.note} onChange={e => set('note', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Follow-up Required?">
        <div className="flex gap-2">
          {['Yes', 'No'].map(v => (
            <button
              key={v}
              onClick={() => set('follow_up_required', v)}
              className={`flex-1 h-9 rounded-xl border text-[13px] font-semibold transition-all ios-press ${
                form.follow_up_required === v
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-muted/50 text-muted-foreground border-border'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </Field>
      <Button onClick={handleSave} disabled={saving} className="w-full h-11 mt-1">
        {saving ? 'Saving…' : 'Save Note'}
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