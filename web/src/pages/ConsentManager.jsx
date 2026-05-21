import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Scale, Plus, CheckCircle2, XCircle, Clock, Shield, FileText } from 'lucide-react';
import { format } from 'date-fns';

const CONSENT_TYPES = [
  { key: 'data_collection', label: 'Data Collection', desc: 'Collection of communication data via the VocaLink app' },
  { key: 'data_storage', label: 'Data Storage', desc: 'Storage of personal and communication data in Supabase (Sydney, Australia)' },
  { key: 'carer_access', label: 'Carer Access', desc: 'Assigned carers can view communication logs and boards' },
  { key: 'therapy_reports', label: 'Therapy Reports', desc: 'Communication data included in therapy and NDIS reports' },
  { key: 'data_sharing', label: 'Data Sharing with Therapists', desc: 'Speech therapists and OTs can access communication history' },
  { key: 'photo_use', label: 'Photo/Image Use', desc: 'Custom images and symbols uploaded to communication boards' },
  { key: 'emergency_contact', label: 'Emergency Contact Notification', desc: 'Emergency contacts may be notified during emergencies' },
];

export default function ConsentManager() {
  const [participants, setParticipants] = useState([]);
  const [selectedP, setSelectedP] = useState(null);
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchParticipants(); }, []);
  useEffect(() => { if (selectedP) fetchConsents(selectedP.id); }, [selectedP]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant');
    setParticipants(data || []);
    if (data?.length) setSelectedP(data[0]);
    setLoading(false);
  };

  const fetchConsents = async (pid) => {
    const { data } = await supabase.from('consent_records').select('*').eq('participant_id', pid);
    setConsents(data || []);
  };

  const updateConsent = async (consentType, granted) => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const existing = consents.find(c => c.consent_type === consentType);
    if (existing) {
      await supabase.from('consent_records').update({ granted, updated_at: new Date().toISOString(), updated_by: user?.id }).eq('id', existing.id);
    } else {
      await supabase.from('consent_records').insert({ consent_type: consentType, participant_id: selectedP.id, granted, granted_by: user?.id, granted_at: new Date().toISOString() });
    }
    fetchConsents(selectedP.id);
    setSaving(false);
  };

  const getConsent = (type) => consents.find(c => c.consent_type === type);

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Consent Manager" subtitle="Australian Privacy Act 1988 — informed consent documentation" />
      <div className="p-6 max-w-5xl mx-auto space-y-5 animate-fade-in">

        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-start gap-3">
          <Shield className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 dark:text-blue-400">
            <strong>Australian Privacy Act 1988 — APP 3:</strong> Personal information must only be collected with informed consent. Participants (or their legal guardians) have the right to withdraw consent at any time. All consent records are timestamped and auditable. Data will not be used beyond the scope of granted consent.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-muted-foreground">Participant:</label>
          <select value={selectedP?.id || ''} onChange={e => setSelectedP(participants.find(p => p.id === e.target.value))} className="h-8 rounded-md border border-input bg-background px-3 text-sm">
            {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Scale className="w-4 h-4 text-primary" />
              Consent Record — {selectedP?.full_name || '...'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {CONSENT_TYPES.map(({ key, label, desc }) => {
              const record = getConsent(key);
              const granted = record?.granted;
              const hasRecord = !!record;
              return (
                <div key={key} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{label}</p>
                      {!hasRecord && <Badge className="bg-gray-100 text-gray-500 text-[9px] h-4">Pending</Badge>}
                      {hasRecord && granted && <Badge className="bg-green-100 text-green-700 text-[9px] h-4 flex items-center gap-0.5"><CheckCircle2 className="w-2 h-2" />Granted</Badge>}
                      {hasRecord && !granted && <Badge className="bg-red-100 text-red-700 text-[9px] h-4 flex items-center gap-0.5"><XCircle className="w-2 h-2" />Withdrawn</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                    {record?.granted_at && (
                      <p className="text-[10px] text-muted-foreground/60 mt-1">Last updated: {format(new Date(record.granted_at), 'd MMM yyyy')}</p>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button size="sm" variant={granted === true ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => updateConsent(key, true)} disabled={saving}>
                      Grant
                    </Button>
                    <Button size="sm" variant={granted === false ? 'destructive' : 'outline'} className="h-7 text-xs" onClick={() => updateConsent(key, false)} disabled={saving}>
                      Withdraw
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="bg-muted/40 rounded-xl p-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Participant Rights Notice:</strong> Under the NDIS Code of Conduct and the Australian Privacy Act 1988, participants have the right to know what personal information is collected, how it is used, who has access to it, and to request corrections or deletion. To exercise data rights, contact your NDIS coordinator or VocaLink Care administrator.
          </p>
        </div>
      </div>
    </div>
  );
}