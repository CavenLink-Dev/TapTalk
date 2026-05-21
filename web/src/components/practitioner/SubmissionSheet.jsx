/**
 * SubmissionSheet — iOS bottom sheet used by the Practitioner dashboard
 * to create any submission type (progress note / goal / plan / task /
 * incident / document upload). Fans out notifications automatically.
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X, Upload, Loader2 } from 'lucide-react';
import { haptics } from '@/lib/haptics';
import { notifyConnectedParties } from '@/lib/notifications';

const TYPE_TITLES = {
  progress_note: 'New Progress Note',
  goal: 'New Goal',
  plan: 'New Plan',
  task: 'New Task for Support Worker',
  incident: 'Incident / Occurrence',
  document: 'Upload Document',
};

export default function SubmissionSheet({ open, onClose, submissionType, reference, practitioner, onCreated }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const reset = () => { setTitle(''); setContent(''); setDueDate(''); setFile(null); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSaving(true); haptics.medium();
    try {
      let file_url; let file_name;
      if (submissionType === 'document' || file) {
        if (!file) throw new Error('Please choose a file to upload.');
        const res = await base44.integrations.Core.UploadFile({ file });
        file_url = res.file_url;
        file_name = file.name;
      }
      const payload = {
        business_id: reference?.business_id,
        participant_id: reference?.participant_id,
        participant_ndis: reference?.participant_ndis,
        participant_name: reference?.participant_name,
        practitioner_id: practitioner?.id,
        practitioner_name: practitioner?.full_name,
        practitioner_type: practitioner?.practitioner_type,
        reference_number: reference?.code,
        submission_type: submissionType,
        title: title.trim() || TYPE_TITLES[submissionType],
        content: content.trim(),
        due_date: dueDate || undefined,
        file_url, file_name,
        visible_to_roles: ['support_worker', 'owner', 'guardian'],
        status: 'new',
      };
      const created = await base44.entities.PractitionerSubmission.create(payload);
      // Fan out notifications to all linked parties (realtime)
      await notifyConnectedParties({ submission: created, reference, actor: practitioner });
      haptics.success();
      reset();
      onCreated?.(created);
      onClose();
    } catch (err) {
      haptics.error();
      setError(err.message || 'Could not submit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => { if (!saving) { reset(); onClose(); } }}
      style={{
        position: 'fixed', inset: 0, zIndex: 70,
        background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 520,
          background: 'rgba(28,28,32,0.98)',
          backdropFilter: 'blur(40px) saturate(180%)',
          borderTop: '0.5px solid rgba(255,255,255,0.10)',
          borderRadius: '20px 20px 0 0',
          padding: '10px 18px max(env(safe-area-inset-bottom), 24px)',
          animation: 'sheet-up 380ms cubic-bezier(0.32,0.72,0,1) both',
          color: '#fff', maxHeight: '92dvh', overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 10px' }}>
          <div style={{ width: 36, height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.22)' }} />
        </div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-bold tracking-tight">{TYPE_TITLES[submissionType] || 'New Submission'}</h2>
          <button onClick={() => { if (!saving) { reset(); onClose(); } }} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-[12px] font-semibold text-white/60 mb-1 block">Title</span>
            <input
              value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Short summary"
              className="w-full h-11 rounded-xl px-3 text-[15px] bg-white/5 border border-white/10 outline-none focus:border-white/30"
              style={{ color: '#fff' }}
            />
          </label>
          {submissionType !== 'document' && (
            <label className="block">
              <span className="text-[12px] font-semibold text-white/60 mb-1 block">Details</span>
              <textarea
                value={content} onChange={(e) => setContent(e.target.value)}
                rows={5}
                placeholder={submissionType === 'incident' ? 'What happened, when, who, antecedents…' : 'Notes for the support team…'}
                className="w-full rounded-xl px-3 py-2 text-[14px] bg-white/5 border border-white/10 outline-none focus:border-white/30 resize-none"
                style={{ color: '#fff' }}
              />
            </label>
          )}
          {submissionType === 'task' && (
            <label className="block">
              <span className="text-[12px] font-semibold text-white/60 mb-1 block">Due date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 rounded-xl px-3 text-[15px] bg-white/5 border border-white/10 outline-none focus:border-white/30"
                style={{ color: '#fff', colorScheme: 'dark' }} />
            </label>
          )}
          {(submissionType === 'document' || submissionType === 'plan') && (
            <label className="flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer" style={{ background: 'rgba(255,255,255,0.04)', border: '0.5px dashed rgba(255,255,255,0.18)' }}>
              <Upload className="w-4 h-4 text-white/70" />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px] font-semibold">Attach file</span>
                <span className="block text-[12px] text-white/55 truncate">{file?.name || 'PDF, image, or report'}</span>
              </span>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
          )}

          {error && <p className="text-[12px] text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit" disabled={saving}
            className="ios-press w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-semibold"
            style={{ background: 'rgba(118,118,128,0.30)', border: '0.5px solid rgba(255,255,255,0.10)', color: '#fff' }}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? 'Submitting…' : 'Submit & Notify Team'}
          </button>
          <p className="text-[11px] text-white/50 text-center">
            Notifies the linked Support Worker, Business Owner, and Parental Supervision instantly.
          </p>
        </form>
      </div>

      <style>{`@keyframes sheet-up { from { transform: translate3d(0,100%,0); } to { transform: translate3d(0,0,0); } }`}</style>
    </div>
  );
}