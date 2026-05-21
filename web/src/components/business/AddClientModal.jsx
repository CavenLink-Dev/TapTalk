/**
 * AddClientModal — iOS sheet for creating a new NDIS participant (BusinessClient).
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';

export default function AddClientModal({ open, onClose, businessId, onCreated }) {
  const [form, setForm] = useState({
    full_name: '', ndis_number: '', primary_disability: '',
    plan_management_type: 'plan_managed', total_funding: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || form.ndis_number.replace(/\s/g, '').length !== 9) {
      haptics.error();
      return;
    }
    setSaving(true);
    haptics.medium();
    try {
      const created = await base44.entities.BusinessClient.create({
        ...form,
        business_id: businessId,
        total_funding: form.total_funding ? Number(form.total_funding) : undefined,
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
          <h2 className="text-lg font-bold tracking-tight">Add Participant</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Full Name</span>
            <Input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} placeholder="As on NDIS plan" required />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">NDIS Number</span>
            <Input
              value={form.ndis_number}
              onChange={(e) => set('ndis_number', e.target.value.replace(/[^0-9]/g, '').slice(0, 9))}
              placeholder="9 digits"
              inputMode="numeric"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Primary Disability</span>
            <Input value={form.primary_disability} onChange={(e) => set('primary_disability', e.target.value)} placeholder="e.g. Autism, Cerebral Palsy" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Plan Management</span>
            <select
              value={form.plan_management_type}
              onChange={(e) => set('plan_management_type', e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
            >
              <option value="self_managed">Self-Managed</option>
              <option value="plan_managed">Plan-Managed</option>
              <option value="agency_managed">Agency-Managed (NDIA)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Total Plan Funding (AUD)</span>
            <Input
              value={form.total_funding}
              onChange={(e) => set('total_funding', e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder="e.g. 85000"
              inputMode="decimal"
            />
          </label>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? 'Saving…' : 'Add Participant'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}