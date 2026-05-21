import { useState } from 'react';
import { X, Save, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import IOSSelect from '@/components/vocalink/IOSSelect';
import supabase from '@/lib/supabaseClient';
import { toast } from 'sonner';

const DISABILITY_TYPES = [
  'Autism Spectrum Disorder', 'Cerebral Palsy', 'Down Syndrome',
  'Acquired Brain Injury', 'Intellectual Disability', 'Physical Disability',
  'Hearing Impairment', 'Vision Impairment', 'Developmental Delay', 'Other',
];

export default function AddParticipantModal({ onClose, onAdded }) {
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', dob: '',
    disability_type: 'Autism Spectrum Disorder',
    communication_level: 'AAC Level 1',
    ndis_number: '', guardian_name: '', guardian_phone: '', notes: '',
    status: 'active', user_type: 'participant',
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.full_name.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').insert(form);
    setSaving(false);
    if (error) {
      toast.error('Failed to add participant: ' + error.message);
    } else {
      toast.success(`${form.full_name} added successfully!`);
      onAdded?.();
      onClose();
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel max-w-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-[0_2px_8px_hsl(var(--primary)/0.12)]">
              <User className="w-[18px] h-[18px] text-primary" strokeWidth={2.25} />
            </div>
            <h3 className="ios-title-1 text-foreground">Add Participant</h3>
          </div>
          <button onClick={onClose} className="ios-press text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-accent">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Full Name *</label>
              <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                placeholder="e.g. Liam Nguyen" required className="h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Email</label>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="participant@email.com" className="h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Phone</label>
              <Input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                placeholder="+61 4xx xxx xxx" className="h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Date of Birth</label>
              <Input type="date" value={form.dob} onChange={e => setForm(f => ({ ...f, dob: e.target.value }))} className="h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">NDIS Number</label>
              <Input value={form.ndis_number} onChange={e => setForm(f => ({ ...f, ndis_number: e.target.value }))}
                placeholder="430xxxxxx" className="h-9 rounded-xl font-mono" />
            </div>
            <IOSSelect
              label="Disability Type"
              value={form.disability_type}
              onChange={e => setForm(f => ({ ...f, disability_type: e.target.value }))}
              options={DISABILITY_TYPES.map(t => ({ value: t, label: t }))}
            />
            <IOSSelect
              label="Communication Level"
              value={form.communication_level}
              onChange={e => setForm(f => ({ ...f, communication_level: e.target.value }))}
              options={['AAC Level 1', 'AAC Level 2', 'AAC Level 3', 'Verbal with support', 'Non-verbal'].map(l => ({ value: l, label: l }))}
            />
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Guardian Name</label>
              <Input value={form.guardian_name} onChange={e => setForm(f => ({ ...f, guardian_name: e.target.value }))}
                placeholder="Guardian full name" className="h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Guardian Phone</label>
              <Input type="tel" value={form.guardian_phone} onChange={e => setForm(f => ({ ...f, guardian_phone: e.target.value }))}
                placeholder="+61 4xx xxx xxx" className="h-9 rounded-xl" />
            </div>
            <div className="col-span-2">
              <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Any relevant notes about this participant…"
                rows={3} className="w-full px-3 py-2 rounded-xl border border-input bg-card text-foreground text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 hairline-t">
            <Button type="button" variant="outline" onClick={onClose} className="h-9">Cancel</Button>
            <Button type="submit" disabled={saving} className="gap-2 h-9">
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving…' : 'Add Participant'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}