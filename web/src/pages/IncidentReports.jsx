import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, Plus, FileText, Clock, CheckCircle2, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

const INCIDENT_TYPES = ['Communication breakdown', 'Behaviour of concern', 'Physical health concern', 'Environmental hazard', 'Medication-related', 'Abuse or neglect (suspected)', 'Safeguarding concern', 'Equipment failure', 'Other'];
const SEVERITY = ['low', 'medium', 'high', 'critical'];

export default function IncidentReports() {
  const [incidents, setIncidents] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', incident_type: '', severity: 'medium', description: '', participant_id: '', occurred_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"), immediate_action: '', reported_to_ndis: false, status: 'open' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchParticipants(); fetchIncidents(); }, []);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant');
    setParticipants(data || []);
    if (data?.length) setForm(f => ({ ...f, participant_id: data[0].id }));
  };

  const fetchIncidents = async () => {
    const { data } = await supabase.from('incident_reports').select('*, profiles(full_name)').order('created_at', { ascending: false });
    setIncidents(data || []);
    setLoading(false);
  };

  const saveIncident = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('incident_reports').insert({ ...form, reported_by: user?.id });
    setSaving(false);
    setShowAdd(false);
    fetchIncidents();
  };

  const severityColor = (s) => ({
    low: 'bg-gray-100 text-gray-600',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
  }[s] || 'bg-gray-100');

  const statusColor = (s) => ({
    open: 'bg-blue-100 text-blue-700',
    investigating: 'bg-yellow-100 text-yellow-700',
    closed: 'bg-green-100 text-green-700',
    reported_to_ndis: 'bg-purple-100 text-purple-700',
  }[s] || 'bg-gray-100');

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Incident Reports" subtitle="NDIS Commission-compliant incident management" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">

        {/* Compliance banner */}
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-start gap-3">
          <FileText className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-700 dark:text-blue-400">
            <strong>NDIS Reportable Incidents:</strong> Under the NDIS Act 2013, registered providers must report specific incidents to the NDIS Quality and Safeguards Commission within 24 hours. These include death, serious injury, abuse, neglect, and unauthorised restrictive practices.{' '}
            <a href="https://www.ndiscommission.gov.au/providers/reportable-incidents" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-0.5">NDIS Commission guide <ExternalLink className="w-2.5 h-2.5" /></a>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex gap-3">
            {[
              { label: 'Open', count: incidents.filter(i => i.status === 'open').length, color: 'text-blue-600' },
              { label: 'Critical', count: incidents.filter(i => i.severity === 'critical').length, color: 'text-red-600' },
              { label: 'Total', count: incidents.length, color: 'text-foreground' },
            ].map(({ label, count, color }) => (
              <div key={label} className="bg-card border border-border/50 rounded-lg px-4 py-2 text-center">
                <p className={`text-xl font-bold ${color}`}>{count}</p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setShowAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Report Incident
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-card border border-border/50 rounded-xl animate-pulse" />)}
          </div>
        ) : incidents.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed border-border rounded-xl text-muted-foreground">
            <AlertTriangle className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p className="text-sm">No incidents recorded</p>
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map(incident => (
              <Card key={incident.id} className="border-border/50 hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-sm text-foreground">{incident.title}</p>
                        <Badge className={`text-[9px] h-4 ${severityColor(incident.severity)}`}>{incident.severity}</Badge>
                        <Badge className={`text-[9px] h-4 ${statusColor(incident.status)}`}>{incident.status?.replace('_', ' ')}</Badge>
                        {incident.reported_to_ndis && <Badge className="text-[9px] h-4 bg-purple-100 text-purple-700">NDIS Reported</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{incident.incident_type} · {incident.profiles?.full_name || 'Unknown participant'}</p>
                      {incident.description && <p className="text-xs text-foreground/70 mt-1.5 line-clamp-2">{incident.description}</p>}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground">{incident.occurred_at ? format(new Date(incident.occurred_at), 'd MMM yyyy') : '—'}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5">{incident.occurred_at ? format(new Date(incident.occurred_at), 'HH:mm') : ''}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Report Incident</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium block mb-1">Incident Title</label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Brief description of what occurred" className="h-9" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Participant</label>
                <select value={form.participant_id} onChange={e => setForm(f => ({ ...f, participant_id: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                  {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Severity</label>
                <select value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                  {SEVERITY.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Incident Type</label>
              <select value={form.incident_type} onChange={e => setForm(f => ({ ...f, incident_type: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select type...</option>
                {INCIDENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Date & Time of Incident</label>
              <Input type="datetime-local" value={form.occurred_at} onChange={e => setForm(f => ({ ...f, occurred_at: e.target.value }))} className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe exactly what happened, in sequence..." className="w-full h-24 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Immediate Actions Taken</label>
              <textarea value={form.immediate_action} onChange={e => setForm(f => ({ ...f, immediate_action: e.target.value }))} placeholder="What was done immediately after the incident?" className="w-full h-16 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.reported_to_ndis} onChange={e => setForm(f => ({ ...f, reported_to_ndis: e.target.checked }))} className="rounded" />
              <span className="text-xs font-medium">Reported to NDIS Quality and Safeguards Commission</span>
            </label>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={saveIncident} disabled={saving || !form.title || !form.participant_id}>
                {saving ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}