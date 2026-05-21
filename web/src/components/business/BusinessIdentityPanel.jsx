/**
 * BusinessIdentityPanel — ABN + NDIS provider registration number capture
 * with a live status badge. Shown in Business Settings.
 */
import { useState, useEffect } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';
import { ShieldCheck, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function BusinessIdentityPanel() {
  const { profile, updateProfile } = useVocaAuth();
  const [form, setForm] = useState({
    business_name: '',
    abn: '',
    ndis_provider_number: '',
    ndis_registered: false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({
      business_name: profile?.business_name || profile?.legal_entity_name || '',
      abn: profile?.abn || '',
      ndis_provider_number: profile?.ndis_provider_number || '',
      ndis_registered: !!profile?.ndis_registered,
    });
  }, [profile?.id]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); haptics.medium();
    await updateProfile({
      business_name: form.business_name,
      abn: form.abn.replace(/\s+/g, ''),
      ndis_provider_number: form.ndis_provider_number,
      ndis_registered: !!form.ndis_registered,
    });
    setSaving(false); setSaved(true); haptics.success();
    setTimeout(() => setSaved(false), 1800);
  };

  const status = form.ndis_registered
    ? { label: 'Registered NDIS Provider', tone: 'bg-success/15 text-success border-success/30', Icon: ShieldCheck }
    : form.ndis_provider_number
      ? { label: 'Pending Verification', tone: 'bg-warning/15 text-warning border-warning/30', Icon: ShieldAlert }
      : { label: 'Unregistered Provider', tone: 'bg-muted text-muted-foreground border-border', Icon: ShieldAlert };

  const StatusIcon = status.Icon;

  return (
    <form onSubmit={save} className="space-y-4">
      {/* Status badge */}
      <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${status.tone}`}>
        <StatusIcon className="w-4 h-4" />
        <span className="text-[13px] font-bold">{status.label}</span>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-muted-foreground mb-1 block">Business / Legal Entity Name</span>
        <Input value={form.business_name} onChange={e => set('business_name', e.target.value)} placeholder="e.g. CavenLink Care Pty Ltd" />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-muted-foreground mb-1 block">ABN</span>
        <Input
          value={form.abn}
          onChange={e => set('abn', e.target.value.replace(/[^0-9 ]/g, ''))}
          inputMode="numeric"
          placeholder="11 digit Australian Business Number"
          className="font-mono"
          maxLength={14}
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-muted-foreground mb-1 block">NDIS Provider Registration #</span>
        <Input
          value={form.ndis_provider_number}
          onChange={e => set('ndis_provider_number', e.target.value)}
          placeholder="From the NDIS Commission portal"
          className="font-mono"
        />
      </label>

      <label className="flex items-center gap-3 px-3 py-3 rounded-xl border border-border bg-card-elevated cursor-pointer">
        <input
          type="checkbox"
          checked={form.ndis_registered}
          onChange={e => set('ndis_registered', e.target.checked)}
          className="w-4 h-4 accent-primary"
        />
        <div>
          <p className="text-[13px] font-semibold text-foreground">I am a registered NDIS provider</p>
          <p className="text-[11px] text-muted-foreground">Tick once your registration with the NDIS Commission is active.</p>
        </div>
      </label>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving} className="gap-2">
          {saved ? <><CheckCircle2 className="w-4 h-4" /> Saved</> : saving ? 'Saving…' : 'Save Identity'}
        </Button>
      </div>
    </form>
  );
}