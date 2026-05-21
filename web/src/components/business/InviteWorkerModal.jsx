/**
 * InviteWorkerModal — send a magic invite email to a support worker.
 * Creates a Worker record (status=invited) + calls the inviteWorker backend
 * function to send an email containing the Business ID and a join link.
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';

export default function InviteWorkerModal({ open, onClose, businessId, businessName, onInvited }) {
  const [form, setForm] = useState({ full_name: '', email: '', role_title: 'Support Worker' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  if (!open) return null;

  const reset = () => {
    setForm({ full_name: '', email: '', role_title: 'Support Worker' });
    setSent(false); setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.full_name.trim()) { haptics.error(); return; }
    setSending(true); setError(''); haptics.medium();
    try {
      const res = await base44.functions.invoke('inviteWorker', {
        business_id: businessId,
        business_name: businessName,
        worker_email: form.email.trim(),
        worker_name: form.full_name.trim(),
        role_title: form.role_title,
      });
      if (res?.data?.success === false) throw new Error(res?.data?.error || 'Invite failed');
      haptics.success();
      setSent(true);
      onInvited?.(res?.data?.worker);
    } catch (err) {
      setError(err.message || 'Could not send invite');
      haptics.error();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={() => { reset(); onClose(); }}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold tracking-tight">Invite Worker</h2>
          <button onClick={() => { reset(); onClose(); }} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto mb-3">
              <MailCheck className="w-7 h-7" />
            </div>
            <p className="text-[15px] font-bold text-foreground">Invite sent</p>
            <p className="text-[12px] text-muted-foreground mt-1">
              {form.email} will receive a magic link with your Business ID.
            </p>
            <div className="flex gap-2 mt-5">
              <Button variant="outline" onClick={() => reset()} className="flex-1">Invite Another</Button>
              <Button onClick={() => { reset(); onClose(); }} className="flex-1">Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="ios-footnote">
              Sends a magic-link email containing your Business ID
              (<code className="font-mono">{businessId}</code>). The worker uses it to sign up
              and is automatically linked to your business.
            </p>

            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Full Name</span>
              <Input value={form.full_name} onChange={e => set('full_name', e.target.value)} required />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Email</span>
              <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} required />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Role</span>
              <Input value={form.role_title} onChange={e => set('role_title', e.target.value)} />
            </label>

            {error && (
              <p className="text-[12px] text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>
            )}

            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => { reset(); onClose(); }} className="flex-1">Cancel</Button>
              <Button type="submit" disabled={sending} className="flex-1">
                {sending ? 'Sending…' : 'Send Invite'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}