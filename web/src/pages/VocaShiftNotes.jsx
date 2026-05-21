/**
 * VocaShiftNotes — simplified, grown-up shift wrap-up.
 *
 * Layout (top → bottom):
 *   • Title bar: "Shift Notes"
 *   • Notes (free text, large)
 *   • Vehicle Kilometres (optional)
 *   • Signature preview (if present)
 *   • Save
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/vocalink/Layout';
import { base44 } from '@/api/base44Client';
import { ChevronLeft, CheckCircle2 } from 'lucide-react';

export default function VocaShiftNotes() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [shift, setShift] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    shift_notes: '',
    km_start: '',
    km_end: '',
    km_route: ''
  });

  useEffect(() => {
    (async () => {
      const all = await base44.entities.Shift.list('-start_time', 200);
      const s = all.find((x) => x.id === id);
      if (s) {
        setShift(s);
        setForm({
          shift_notes: s.shift_notes || '',
          km_start: s.km_start ?? '',
          km_end: s.km_end ?? '',
          km_route: s.km_route || ''
        });
      }
    })();
  }, [id]);

  const total = useMemo(() => {
    const a = parseFloat(form.km_start);
    const b = parseFloat(form.km_end);
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.max(0, b - a);
  }, [form.km_start, form.km_end]);

  async function save() {
    if (!shift) return;
    setSaving(true);
    await base44.entities.Shift.update(shift.id, {
      shift_notes: form.shift_notes,
      km_start: form.km_start === '' ? null : parseFloat(form.km_start),
      km_end: form.km_end === '' ? null : parseFloat(form.km_end),
      km_total: total,
      km_route: form.km_route
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  }

  if (!shift) {
    return (
      <Layout>
        <div className="page-pad ios-body text-muted-foreground">Loading…</div>
      </Layout>);

  }

  const glassCard = {
    background: 'hsl(var(--card) / 0.7)',
    backdropFilter: 'saturate(180%) blur(22px)',
    WebkitBackdropFilter: 'saturate(180%) blur(22px)',
    border: '0.5px solid hsl(var(--border) / 0.7)',
    boxShadow: '0 1px 2px hsl(0 0% 0% / 0.04), 0 8px 24px hsl(0 0% 0% / 0.05)'
  };

  return (
    <Layout>
      <div className="flex flex-col h-full overflow-hidden bg-background">
        {/* Top bar — minimal */}
        <div className="ios-blur hairline-b px-3 py-2 flex items-center gap-2 sticky top-0 z-10">
          <button
            onClick={() => navigate(-1)}
            className="ios-press inline-flex items-center gap-1 text-foreground/80 font-semibold pr-2 py-1.5">
            
            <ChevronLeft className="w-5 h-5" strokeWidth={2.5} /> Back
          </button>
          <div className="flex-1 text-center">
            <p className="ios-title-2 text-foreground">Shift Notes</p>
          </div>
          <div className="w-16" />
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6 ios-stagger">

          {/* Participant strip */}
          <div className="px-2">
            
            
            

            
          </div>

          {/* Notes — the headline section */}
          <section>
            <div className="flex items-center justify-between mb-2 px-2">
              <h2 className="ios-title-1 font-bold text-foreground text-left">Shift Notes</h2>
              <span className="ios-caption text-muted-foreground/70">(Required)</span>
            </div>
            <div className="rounded-2xl overflow-hidden" style={glassCard}>
              <textarea
                value={form.shift_notes}
                onChange={(e) => setForm({ ...form, shift_notes: e.target.value })}
                placeholder="Write what happened during this shift — activities, mood, meals, medication, incidents, handover info…"
                rows={10}
                className="w-full bg-transparent ios-body text-foreground focus:outline-none resize-y leading-relaxed px-5 py-4 my-2 mx-auto" />
              
            </div>
          </section>

          {/* Vehicle kilometres — optional */}
          <section>
            <div className="flex items-center justify-between px-1 mb-3">
              <h2 className="ios-large-title font-bold text-foreground text-left">
                Vehicle Kilometres
              </h2>
              <span className="ios-caption text-muted-foreground/70">(Optional)</span>
            </div>
            <div className="rounded-2xl overflow-hidden" style={glassCard}>
              <div className="px-5 py-3.5 flex items-center">
                <span className="ios-body flex-1 text-foreground">Start (km)</span>
                <input
                  inputMode="decimal"
                  value={form.km_start}
                  onChange={(e) => setForm({ ...form, km_start: e.target.value })}
                  placeholder="0"
                  className="w-28 text-right bg-transparent ios-body tabular text-foreground focus:outline-none" />
                
              </div>
              <div className="ml-5 mr-5 h-px bg-border/60" />
              <div className="px-5 py-3.5 flex items-center">
                <span className="ios-body flex-1 text-foreground">End (km)</span>
                <input
                  inputMode="decimal"
                  value={form.km_end}
                  onChange={(e) => setForm({ ...form, km_end: e.target.value })}
                  placeholder="0"
                  className="w-28 text-right bg-transparent ios-body tabular text-foreground focus:outline-none" />
                
              </div>
              <div className="ml-5 mr-5 h-px bg-border/60" />
              <div className="px-5 py-3.5 flex items-center">
                <span className="ios-body flex-1 text-muted-foreground">Total</span>
                <span className="ios-body tabular font-semibold text-foreground">{total.toFixed(1)} km</span>
              </div>
              <div className="ml-5 mr-5 h-px bg-border/60" />
              <textarea
                value={form.km_route}
                onChange={(e) => setForm({ ...form, km_route: e.target.value })}
                placeholder="Route — e.g. Home → Shops → Therapy → Home"
                rows={2}
                className="w-full bg-transparent px-5 py-3 ios-body text-foreground focus:outline-none resize-y leading-relaxed" />
              
            </div>
          </section>

          {/* Signature preview */}
          {shift.signature_data &&
          <section>
              <div className="flex items-center justify-between px-1 mb-3">
                <h2 className="ios-large-title font-bold text-foreground text-left">
                  Carer Signature
                </h2>
                <span className="ios-caption text-muted-foreground/70">(Signed)</span>
              </div>
              <div className="rounded-2xl overflow-hidden p-3" style={glassCard}>
                <img
                src={shift.signature_data}
                alt="Carer signature"
                className="w-full h-28 object-contain bg-white rounded-xl" />
              
              </div>
            </section>
          }

          {/* Save — grown-up graphite action */}
          <div className="pt-1 pb-8">
            <button
              onClick={save}
              disabled={saving}
              className="ios-press w-full h-14 rounded-2xl font-semibold text-[17px] text-white inline-flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                background: 'hsl(220 16% 22%)',
                boxShadow: '0 4px 16px hsl(220 16% 0% / 0.18)'
              }}>
              
              {saved && <CheckCircle2 className="w-5 h-5" strokeWidth={2.4} />}
              {saved ? 'Saved' : saving ? 'Saving…' : 'Save Shift Notes'}
            </button>
          </div>
        </div>
      </div>
    </Layout>);

}