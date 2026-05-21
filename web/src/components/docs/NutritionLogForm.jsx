import { useState } from 'react';
import { Button } from '@/components/ui/button';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

const TEXTURE_OPTIONS = ['Regular', 'Minced & moist', 'Soft & bite-sized', 'Pureed', 'Liquidised', 'Tube fed'];
const FLUID_OPTIONS = ['Thin', 'Slightly thick', 'Mildly thick', 'Moderately thick', 'Extremely thick'];
const APPETITE_OPTIONS = ['Excellent', 'Good', 'Fair', 'Poor', 'Refused'];

export default function NutritionLogForm({ participant, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    meal: '',
    food_consumed: '',
    texture_level: '',
    fluid_consumed: '',
    fluid_consistency: '',
    appetite: '',
    assistance_required: '',
    concerns: '',
    staff_name: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.food_consumed && !form.fluid_consumed) { toast.error('Please log at least food or fluid intake.'); return; }
    setSaving(true);
    const { error } = await supabase.from('participant_doc_entries').insert({
      participant_id: participant?.id,
      doc_type: 'nutrition_log',
      data: form,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save.'); return; }
    toast.success('Nutrition log saved.');
    onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Meal">
          <select value={form.meal} onChange={e => set('meal', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {['Breakfast', 'Morning tea', 'Lunch', 'Afternoon tea', 'Dinner', 'Supper'].map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Food Consumed">
        <textarea rows={2} placeholder="What was eaten and approx. quantity…" value={form.food_consumed} onChange={e => set('food_consumed', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Texture Level (IDDSI)">
          <select value={form.texture_level} onChange={e => set('texture_level', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {TEXTURE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Appetite">
          <select value={form.appetite} onChange={e => set('appetite', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {APPETITE_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fluids Consumed (mL)">
          <input type="number" placeholder="e.g. 250" value={form.fluid_consumed} onChange={e => set('fluid_consumed', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
        </Field>
        <Field label="Fluid Consistency">
          <select value={form.fluid_consistency} onChange={e => set('fluid_consistency', e.target.value)}
            className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select…</option>
            {FLUID_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Assistance Required">
        <input placeholder="e.g. Full assist, prompting, independent" value={form.assistance_required} onChange={e => set('assistance_required', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Field label="Concerns / Observations">
        <textarea rows={2} placeholder="Choking, refusal, changes in appetite…" value={form.concerns} onChange={e => set('concerns', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
      </Field>
      <Field label="Staff Name">
        <input placeholder="Your name" value={form.staff_name} onChange={e => set('staff_name', e.target.value)}
          className="w-full text-[13px] bg-muted/50 border border-border rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </Field>
      <Button onClick={handleSave} disabled={saving} className="w-full h-11 mt-1">
        {saving ? 'Saving…' : 'Save Nutrition Log'}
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