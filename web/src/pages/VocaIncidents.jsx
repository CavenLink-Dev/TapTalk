import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ClipboardList, Plus, AlertTriangle, X, Save } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

// Fix: incidents.user_id is the participant owner. The form's participant_id
// field is stored as user_id in the schema. incidents.profiles join uses user_id FK.

const SEVERITY_COLORS = {
  low:      'bg-primary/10 text-primary border-primary/30',
  medium:   'bg-warning/10 text-warning border-warning/30',
  high:     'bg-warning/15 text-warning border-warning/40',
  critical: 'bg-destructive/10 text-destructive border-destructive/30',
};

const INCIDENT_TYPES = [
  'Communication Breakdown', 'Behavioural Incident', 'Physical Injury',
  'Medication Error', 'Safeguarding Concern', 'Property Damage',
  'Unauthorised Absence', 'Restrictive Practice', 'Complaint', 'Other',
];

export default function VocaIncidents() {
  const { user, profile } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({
    user_id: '',
    incident_type: 'Communication Breakdown',
    severity: 'medium',
    description: '',
    location: '',
    reported_to_ndis: false,
    occurred_at: new Date().toISOString().slice(0, 16),
  });

  useEffect(() => {
    // Fetch participants — check both user_type and role column (migration 011)
    supabase
      .from('profiles')
      .select('id, full_name')
      .or('user_type.eq.participant,role.eq.participant')
      .then(({ data }) => {
        setParticipants(data || []);
        if (data?.length) setForm(f => ({ ...f, user_id: data[0].id }));
      });
    fetchIncidents();
  }, []);

  async function fetchIncidents() {
    setLoading(true);
    // incidents.user_id FK → profiles(id)
    const { data } = await supabase
      .from('incidents')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false });
    setIncidents(data || []);
    setLoading(false);
  }

  async function submitIncident(e) {
    e.preventDefault();
    const payload = {
      user_id:          form.user_id,
      incident_type:    form.incident_type,
      severity:         form.severity,
      description:      form.description,
      location:         form.location || null,
      reported_to_ndis: form.reported_to_ndis,
      occurred_at:      form.occurred_at ? new Date(form.occurred_at).toISOString() : new Date().toISOString(),
      status:           'open',
    };
    const { data } = await supabase.from('incidents').insert(payload).select().single();
    await logAction({
      action: 'REPORT_INCIDENT',
      entity: 'incidents',
      entityId: data?.id,
      participantId: form.user_id,
      carerId: user?.id,
      carerEmail: user?.email,
    });
    setShowForm(false);
    fetchIncidents();
  }

  const filtered = filter === 'all' ? incidents : incidents.filter(i => i.status === filter);

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in">
        <PageHeader
          icon={ClipboardList}
          title="Incident Reporting"
          subtitle="NDIS Commission compliant incident management"
          actions={
            <Button size="sm" className="gap-1.5 h-9" onClick={() => setShowForm(true)}>
              <Plus className="w-3.5 h-3.5" /> Report Incident
            </Button>
          }
        />

        <div className="callout border-warning bg-warning/5 mb-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-warning">Mandatory Reporting Obligation</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Under the NDIS Act 2013 and NDIS Practice Standards, registered providers must report certain
                incidents to the NDIS Commission within specified timeframes. Critical incidents within 24 hours;
                non-critical within 5 business days.
              </p>
            </div>
          </div>
        </div>

        <div className="ios-segmented w-full sm:w-fit mb-5">
          {[['all', 'All'], ['open', 'Open'], ['under_review', 'Review'], ['resolved', 'Resolved']].map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)} aria-selected={filter === v} className="ios-segment whitespace-nowrap">
              {l}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="card-cl py-16 text-center">
            <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-semibold text-foreground text-sm">No incidents recorded</h3>
            <p className="text-xs text-muted-foreground mt-1">All clear. Document any incidents as they occur.</p>
          </div>
        ) : (
          <div className="space-y-2.5 ios-stagger">
            {filtered.map(incident => (
              <div key={incident.id} className="card-cl ios-press p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-2">
                      <Badge variant="outline" className={`text-[10px] font-semibold uppercase ${SEVERITY_COLORS[incident.severity]}`}>
                        {incident.severity}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] font-semibold">{incident.incident_type}</Badge>
                      <Badge variant="outline" className="text-[10px] font-semibold capitalize">
                        {incident.status?.replace('_', ' ')}
                      </Badge>
                      {incident.reported_to_ndis && (
                        <Badge variant="outline" className="text-[10px] font-semibold bg-primary/10 text-primary border-primary/30">
                          NDIS Notified
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {incident.profiles?.full_name || 'Unknown participant'}
                    </p>
                    <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">{incident.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-mono text-muted-foreground">
                      {new Date(incident.occurred_at || incident.created_at).toLocaleDateString('en-AU')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <div className="modal-overlay" onClick={() => setShowForm(false)}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="ios-title-1 text-foreground">Report Incident</h3>
                <button onClick={() => setShowForm(false)} className="ios-press p-1.5 rounded-lg hover:bg-accent">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <form onSubmit={submitIncident} className="space-y-3.5">
                <IOSSelect
                  label="Participant"
                  value={form.user_id}
                  onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))}
                  options={participants.map(p => ({ value: p.id, label: p.full_name }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <IOSSelect
                    label="Type"
                    value={form.incident_type}
                    onChange={e => setForm(f => ({ ...f, incident_type: e.target.value }))}
                    options={INCIDENT_TYPES.map(t => ({ value: t, label: t }))}
                  />
                  <IOSSelect
                    label="Severity"
                    value={form.severity}
                    onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}
                    options={['low', 'medium', 'high', 'critical'].map(s => ({
                      value: s,
                      label: s.charAt(0).toUpperCase() + s.slice(1),
                    }))}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Date &amp; Time</label>
                  <Input
                    type="datetime-local"
                    value={form.occurred_at}
                    onChange={e => setForm(f => ({ ...f, occurred_at: e.target.value }))}
                    className="h-9 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Description *</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    required
                    placeholder="Describe what happened, where, who was present…"
                    rows={4}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-card text-foreground text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-foreground mb-1.5 block">Location</label>
                  <Input
                    value={form.location}
                    onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    placeholder="e.g. Community centre, participant's home"
                    className="h-9 rounded-xl"
                  />
                </div>
                <div className="flex items-center gap-2.5 pt-1 p-3 rounded-xl bg-card-elevated border border-border">
                  <input
                    type="checkbox"
                    id="ndis_reported"
                    checked={form.reported_to_ndis}
                    onChange={e => setForm(f => ({ ...f, reported_to_ndis: e.target.checked }))}
                    className="w-4 h-4 rounded border-input accent-primary cursor-pointer"
                  />
                  <label htmlFor="ndis_reported" className="text-[12px] text-foreground cursor-pointer font-medium">
                    Reported / will be reported to NDIS Commission
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)} className="h-9">
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" className="gap-1.5 h-9">
                    <Save className="w-3.5 h-3.5" /> Submit Report
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
