/**
 * AddWorkerModal — iOS sheet for adding a Support Worker to the business.
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';

export default function AddWorkerModal({ open, onClose, businessId, onCreated }) {
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', role_title: 'Support Worker',
    employment_type: 'casual', hourly_rate: '',
    ndis_worker_screening_number: '', ndis_worker_screening_expiry: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) { haptics.error(); return; }
    setSaving(true);
    haptics.medium();
    try {
      const created = await base44.entities.Worker.create({
        ...form,
        business_id: businessId,
        hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : undefined,
        status: 'pending_onboarding',
      });
      haptics.success();
      onCreated?.(created);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold tracking-tight">Add Support Worker</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Full Name</span>
            <Input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Email</span>
              <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Phone</span>
              <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} inputMode="tel" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Role</span>
            <Input value={form.role_title} onChange={(e) => set('role_title', e.target.value)} placeholder="Support Worker, Team Leader…" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Employment</span>
              <select
                value={form.employment_type}
                onChange={(e) => set('employment_type', e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="casual">Casual</option>
                <option value="contractor">Contractor</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Hourly Rate (AUD)</span>
              <Input
                value={form.hourly_rate}
                onChange={(e) => set('hourly_rate', e.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                placeholder="e.g. 38.50"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">NDIS Worker Screening #</span>
            <Input
              value={form.ndis_worker_screening_number}
              onChange={(e) => set('ndis_worker_screening_number', e.target.value)}
              placeholder="From DHS SA Worker Screening Unit"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Screening Expiry</span>
            <Input
              type="date"
              value={form.ndis_worker_screening_expiry}
              onChange={(e) => set('ndis_worker_screening_expiry', e.target.value)}
            />
          </label>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? 'Saving…' : 'Add Worker'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}