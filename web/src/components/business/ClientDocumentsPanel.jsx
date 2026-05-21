/**
 * ClientDocumentsPanel — upload + list NDIS plans and supporting docs on a client.
 */
import { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';
import { Upload, FileText, ExternalLink, Trash2 } from 'lucide-react';

const DOC_TYPES = [
  { value: 'ndis_plan', label: 'NDIS Plan' },
  { value: 'behaviour_support_plan', label: 'Behaviour Support Plan' },
  { value: 'ot_report', label: 'OT Report' },
  { value: 'speech_report', label: 'Speech Pathology Report' },
  { value: 'consent_form', label: 'Consent Form' },
  { value: 'service_agreement', label: 'Service Agreement' },
  { value: 'other', label: 'Other' },
];

function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ClientDocumentsPanel({ client, currentUserEmail, onUpdated }) {
  const fileRef = useRef();
  const [pickedFile, setPickedFile] = useState(null);
  const [docType, setDocType] = useState('ndis_plan');
  const [label, setLabel] = useState('');
  const [uploading, setUploading] = useState(false);

  const documents = client?.documents || [];

  const upload = async (e) => {
    e.preventDefault();
    if (!pickedFile) { haptics.error(); return; }
    setUploading(true); haptics.medium();
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: pickedFile });
      const newDoc = {
        label: label.trim() || pickedFile.name,
        doc_type: docType,
        file_url,
        uploaded_by: currentUserEmail || 'unknown',
        uploaded_at: new Date().toISOString(),
      };
      const updated = await base44.entities.BusinessClient.update(client.id, {
        documents: [...documents, newDoc],
      });
      haptics.success();
      setPickedFile(null);
      setLabel('');
      setDocType('ndis_plan');
      if (fileRef.current) fileRef.current.value = '';
      onUpdated?.(updated);
    } finally {
      setUploading(false);
    }
  };

  const remove = async (idx) => {
    if (!confirm('Remove this document?')) return;
    haptics.warning?.();
    const next = documents.filter((_, i) => i !== idx);
    const updated = await base44.entities.BusinessClient.update(client.id, { documents: next });
    onUpdated?.(updated);
  };

  return (
    <div className="space-y-4">
      {/* Upload form */}
      <form onSubmit={upload} className="ios-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-primary" />
          <h3 className="text-[14px] font-bold text-foreground">Upload Document</h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Type</span>
            <select
              value={docType}
              onChange={e => setDocType(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
            >
              {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Label (optional)</span>
            <input
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. Plan 2024–2026"
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-muted-foreground mb-1 block">File (PDF, image, doc)</span>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
            onChange={e => setPickedFile(e.target.files?.[0] || null)}
            className="w-full text-[12px] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground file:font-semibold"
          />
        </label>

        <div className="flex justify-end">
          <Button type="submit" disabled={uploading || !pickedFile}>
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </div>
      </form>

      {/* Existing docs */}
      <section className="ios-card overflow-hidden">
        <div className="px-4 py-3 hairline-b">
          <h3 className="text-[14px] font-bold text-foreground">Documents on file</h3>
        </div>
        {documents.length === 0 ? (
          <p className="text-[12px] text-muted-foreground px-4 py-6 text-center">No documents uploaded yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {documents.map((d, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-foreground truncate">{d.label || d.doc_type}</p>
                  <p className="ios-caption">
                    {DOC_TYPES.find(t => t.value === d.doc_type)?.label || d.doc_type}
                    {' · '}Uploaded {fmt(d.uploaded_at)} by {d.uploaded_by || 'unknown'}
                  </p>
                </div>
                {d.file_url && (
                  <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="ios-press w-9 h-9 rounded-md hover:bg-muted flex items-center justify-center text-primary" aria-label="Open">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button onClick={() => remove(i)} className="ios-press w-9 h-9 rounded-md hover:bg-destructive/10 text-destructive flex items-center justify-center" aria-label="Remove">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}