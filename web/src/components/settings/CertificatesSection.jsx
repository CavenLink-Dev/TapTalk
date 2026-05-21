import { useState, useEffect, useRef } from 'react';
import { Plus, Award, Trash2, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const STORAGE_KEY = 'vocalink_certificates';

function daysUntilExpiry(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.ceil(diff / 86400000);
}

/** Drum-roller / slot-machine scroll picker */
function DrumPicker({ value, onChange, min = 1, max = 30, label }) {
  const containerRef = useRef(null);
  const ITEM_H = 36;

  const items = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  const idx = items.indexOf(value);

  // On scroll, snap to nearest value
  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const snappedIdx = Math.round(el.scrollTop / ITEM_H);
    const clamped = Math.max(0, Math.min(snappedIdx, items.length - 1));
    onChange(items[clamped]);
  }

  // Scroll to current value on mount / value change
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
  }, [idx]);

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="relative w-16 overflow-hidden rounded-2xl border border-border bg-muted/40">
        {/* Selection highlight */}
        <div
          className="absolute left-0 right-0 pointer-events-none z-10 rounded-xl"
          style={{ top: ITEM_H, height: ITEM_H, background: 'hsl(var(--primary)/0.12)', borderTop: '1px solid hsl(var(--primary)/0.3)', borderBottom: '1px solid hsl(var(--primary)/0.3)' }}
        />
        {/* Fade top */}
        <div className="absolute top-0 left-0 right-0 h-9 pointer-events-none z-10"
          style={{ background: 'linear-gradient(to bottom, hsl(var(--muted)/0.85), transparent)' }} />
        {/* Fade bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-9 pointer-events-none z-10"
          style={{ background: 'linear-gradient(to top, hsl(var(--muted)/0.85), transparent)' }} />

        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="overflow-y-scroll"
          style={{ height: ITEM_H * 3, scrollSnapType: 'y mandatory', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Padding so first and last items can center */}
          <div style={{ height: ITEM_H }} />
          {items.map(n => (
            <div
              key={n}
              style={{ height: ITEM_H, scrollSnapAlign: 'center' }}
              className={`flex items-center justify-center text-[15px] font-bold transition-colors ${n === value ? 'text-primary' : 'text-muted-foreground'}`}
            >
              {n}
            </div>
          ))}
          <div style={{ height: ITEM_H }} />
        </div>
      </div>
    </div>
  );
}

function CertBadge({ days }) {
  if (days === null) return null;
  if (days < 0) return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/25">
      <AlertTriangle className="w-3 h-3" /> Expired {Math.abs(days)}d ago
    </span>
  );
  if (days <= 30) return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/25">
      <Clock className="w-3 h-3" /> Expires in {days}d
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/25">
      <CheckCircle2 className="w-3 h-3" /> Valid
    </span>
  );
}

function AddCertModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ name: '', cert_id: '', expiry: '', remind_count: 3, remind_unit: 'days' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  function handleAdd() {
    if (!form.name || !form.expiry) { toast.error('Name and expiry date are required.'); return; }
    onAdd({ ...form, id: Date.now().toString() });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-card border border-border rounded-t-3xl sm:rounded-2xl w-full sm:max-w-md p-5 shadow-2xl animate-slide-up sm:animate-ios-pop">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-foreground text-[17px]">Add Certificate</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors text-sm font-semibold">Cancel</button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Certificate Name *</label>
            <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. First Aid Certificate" className="h-10" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Certificate ID / Reference</label>
            <Input value={form.cert_id} onChange={e => set('cert_id', e.target.value)} placeholder="e.g. FA-2024-00123" className="h-10 font-mono" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Expiry Date *</label>
            <input
              type="date"
              value={form.expiry}
              onChange={e => set('expiry', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-muted/40 text-foreground text-[13px] focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Reminder picker */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Remind Me Before Expiry</label>
            <div className="bg-muted/40 rounded-2xl border border-border p-4 flex items-center justify-center gap-6">
              <DrumPicker value={form.remind_count} onChange={v => set('remind_count', v)} min={1} max={90} label="Amount" />
              <div className="flex flex-col items-center gap-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unit</p>
                <div className="flex flex-col gap-1.5">
                  {['days', 'weeks'].map(u => (
                    <button
                      key={u}
                      onClick={() => set('remind_unit', u)}
                      className={`px-3 py-1.5 rounded-xl text-[12px] font-bold border transition-all ios-press capitalize ${
                        form.remind_unit === u
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card text-muted-foreground border-border'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 text-center">
                <p className="text-[13px] text-foreground font-semibold leading-relaxed">
                  Notify <span className="text-primary font-bold">{form.remind_count}</span> {form.remind_unit} before expiry
                </p>
              </div>
            </div>
          </div>
        </div>

        <Button onClick={handleAdd} className="w-full h-11 mt-5">
          Add Certificate
        </Button>
      </div>
    </div>
  );
}

export default function CertificatesSection() {
  const [certs, setCerts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  });
  const [showModal, setShowModal] = useState(false);

  function saveCerts(updated) {
    setCerts(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  function handleAdd(cert) {
    saveCerts([...certs, cert]);
    toast.success('Certificate added.');
  }

  function handleDelete(id) {
    saveCerts(certs.filter(c => c.id !== id));
    toast.success('Certificate removed.');
  }

  return (
    <div className="card-cl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Certificates & Qualifications</h2>
          <p className="text-[12px] text-muted-foreground mt-1">Track your NDIS worker credentials and get notified before they expire.</p>
        </div>
        <Button size="sm" onClick={() => setShowModal(true)} className="gap-1.5 h-9 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add
        </Button>
      </div>

      {certs.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-border rounded-2xl">
          <Award className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-[13px] text-muted-foreground font-medium">No certificates added yet.</p>
          <p className="text-[11px] text-muted-foreground/70 mt-0.5">Add First Aid, NDIS Worker Screening, etc.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {certs.map(cert => {
            const days = daysUntilExpiry(cert.expiry);
            const isExpired = days !== null && days < 0;
            const isWarn = days !== null && days >= 0 && days <= 30;
            return (
              <div
                key={cert.id}
                className={`flex items-start gap-3 p-4 rounded-2xl border transition-colors ${
                  isExpired ? 'bg-destructive/5 border-destructive/25' :
                  isWarn ? 'bg-warning/5 border-warning/20' :
                  'bg-card-elevated border-border'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isExpired ? 'bg-destructive/10' : isWarn ? 'bg-warning/10' : 'bg-primary/10'
                }`}>
                  <Award className={`w-4 h-4 ${isExpired ? 'text-destructive' : isWarn ? 'text-warning' : 'text-primary'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <p className="font-semibold text-foreground text-[14px] leading-snug">{cert.name}</p>
                    <CertBadge days={days} />
                  </div>
                  {cert.cert_id && (
                    <p className="text-[11px] text-muted-foreground font-mono mt-0.5">ID: {cert.cert_id}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    <p className="text-[11px] text-muted-foreground">
                      Expires: <span className="font-semibold text-foreground">
                        {cert.expiry ? new Date(cert.expiry).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </span>
                    </p>
                    <span className="text-muted-foreground/30">·</span>
                    <p className="text-[11px] text-muted-foreground">
                      Reminder: <span className="font-semibold text-foreground">{cert.remind_count} {cert.remind_unit} before</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(cert.id)}
                  className="ios-press text-muted-foreground hover:text-destructive transition-colors p-1.5 -mr-1 shrink-0"
                  aria-label="Remove certificate"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showModal && <AddCertModal onClose={() => setShowModal(false)} onAdd={handleAdd} />}
    </div>
  );
}