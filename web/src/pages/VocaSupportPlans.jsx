import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Plus, FileText, X, Users } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

export default function VocaSupportPlans() {
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: '', review_date: '', ndis_plan_start: '', ndis_plan_end: '', plan_manager: '', key_goals: '' });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from('profiles').select('id, full_name')
      .or('user_type.eq.participant,role.eq.participant')
      .then(({ data }) => { setParticipants(data || []); if (data?.length) setSelectedPart(data[0].id); });
  }, []);

  useEffect(() => { if (selectedPart) fetchPlans(); }, [selectedPart]);

  async function fetchPlans() {
    setLoading(true);
    const { data } = await supabase.from('support_plans').select('*').eq('participant_id', selectedPart).order('created_at', { ascending: false });
    setPlans(data || []);
    setLoading(false);
  }

  async function savePlan(e) {
    e.preventDefault();
    setSaving(true);
    await supabase.from('support_plans').insert({
      participant_id: selectedPart, ...form, created_at: new Date().toISOString(),
    });
    setSaving(false);
    setShowForm(false);
    setForm({ title: '', review_date: '', ndis_plan_start: '', ndis_plan_end: '', plan_manager: '', key_goals: '' });
    fetchPlans();
  }

  const currentPlan = plans.find(p => p.is_current) || plans[0];

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in">
        <PageHeader
          icon={BookOpen}
          title="Support Plans"
          subtitle="View and reference NDIS support plans for each participant"
          actions={
            <div className="flex gap-2 items-center">
              <IOSSelect
                icon={Users}
                value={selectedPart}
                onChange={e => setSelectedPart(e.target.value)}
                options={participants.map(p => ({ value: p.id, label: p.full_name || p.display_name }))}
                className="min-w-[180px]"
              />
              <Button size="sm" className="gap-1.5 h-9" onClick={() => setShowForm(true)}>
                <Plus className="w-3.5 h-3.5" /> Add Plan
              </Button>
            </div>
          }
        />

        {/* Current plan highlight */}
        {currentPlan && (
          <div className="card-cl overflow-hidden mb-5">
            <div className="h-1 cl-gradient" />
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-[10px] font-bold text-primary uppercase tracking-[0.1em] mb-1">Current NDIS Support Plan</p>
                  <h2 className="text-xl font-bold text-foreground tracking-tight">{currentPlan.title}</h2>
                </div>
                <Badge variant="outline" className="text-[10px] font-semibold bg-success/10 text-success border-success/30 uppercase tracking-wider gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" /> Active
                </Badge>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mt-4">
                {currentPlan.ndis_plan_start && (
                  <div className="bg-card-elevated rounded-md border border-border p-3">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Plan Start</p>
                    <p className="text-foreground font-mono font-semibold text-sm mt-1">
                      {new Date(currentPlan.ndis_plan_start).toLocaleDateString('en-AU')}
                    </p>
                  </div>
                )}
                {currentPlan.ndis_plan_end && (
                  <div className="bg-card-elevated rounded-md border border-border p-3">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Plan End / Review</p>
                    <p className="text-foreground font-mono font-semibold text-sm mt-1">
                      {new Date(currentPlan.ndis_plan_end).toLocaleDateString('en-AU')}
                    </p>
                  </div>
                )}
                {currentPlan.plan_manager && (
                  <div className="bg-card-elevated rounded-md border border-border p-3">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Plan Manager</p>
                    <p className="text-foreground font-semibold text-sm mt-1">{currentPlan.plan_manager}</p>
                  </div>
                )}
              </div>
              {currentPlan.key_goals && (
                <div className="mt-4 callout">
                  <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">Key Goals</p>
                  <p className="text-foreground text-sm leading-relaxed">{currentPlan.key_goals}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Plans list */}
        {loading ? (
          <div className="space-y-2.5">{[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : plans.length === 0 ? (
          <div className="card-cl py-16 text-center">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-semibold text-foreground text-sm">No support plans added</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Add the participant's NDIS support plan for reference.</p>
            <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Plan
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Plan History</h2>
            {plans.map(plan => (
              <div key={plan.id} className="card-cl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-primary/10 border border-primary/20 rounded-md flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm truncate">{plan.title}</p>
                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                      {plan.ndis_plan_start ? new Date(plan.ndis_plan_start).toLocaleDateString('en-AU') : 'No start date'}
                      {plan.ndis_plan_end ? ` – ${new Date(plan.ndis_plan_end).toLocaleDateString('en-AU')}` : ''}
                      {plan.plan_manager ? ` · ${plan.plan_manager}` : ''}
                    </p>
                  </div>
                </div>
                {plan.is_current && (
                  <Badge variant="outline" className="text-[10px] font-semibold bg-primary/10 text-primary border-primary/30 uppercase tracking-wider shrink-0">
                    Current
                  </Badge>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Add plan modal — iOS sheet */}
        {showForm && (
          <div className="modal-overlay" onClick={() => setShowForm(false)}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="ios-title-1 text-foreground">Add Support Plan</h3>
                <button onClick={() => setShowForm(false)} className="ios-press p-1.5 rounded-lg hover:bg-accent"><X className="w-4 h-4 text-muted-foreground hover:text-foreground" /></button>
              </div>
              <form onSubmit={savePlan} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Plan Title</label>
                  <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. NDIS Support Plan 2025–2026" required className="h-9 rounded-xl" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Plan Start</label>
                    <Input type="date" value={form.ndis_plan_start} onChange={e => setForm(f => ({ ...f, ndis_plan_start: e.target.value }))} className="h-9 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Plan End</label>
                    <Input type="date" value={form.ndis_plan_end} onChange={e => setForm(f => ({ ...f, ndis_plan_end: e.target.value }))} className="h-9 rounded-xl" />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Plan Manager</label>
                  <Input value={form.plan_manager} onChange={e => setForm(f => ({ ...f, plan_manager: e.target.value }))} placeholder="Organisation or individual" className="h-9 rounded-xl" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Key Goals Summary</label>
                  <textarea
                    value={form.key_goals}
                    onChange={e => setForm(f => ({ ...f, key_goals: e.target.value }))}
                    placeholder="Brief summary of the main NDIS plan goals…"
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-card text-foreground text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)} className="h-9">Cancel</Button>
                  <Button type="submit" size="sm" disabled={saving} className="h-9">{saving ? 'Saving…' : 'Save Plan'}</Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}