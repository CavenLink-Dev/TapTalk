import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, CheckCircle2, XCircle, Clock, Users } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

const CONSENT_TYPES = [
  { key: 'data_collection', label: 'Data Collection', description: 'Collect communication logs and usage data from the VocaLink app' },
  { key: 'data_sharing_therapists', label: 'Share with Therapists', description: 'Share communication data with assigned speech/occupational therapists' },
  { key: 'data_sharing_family', label: 'Share with Family', description: 'Share progress reports and communication logs with family/guardians' },
  { key: 'video_recording', label: 'Video & Photo', description: 'Use participant photos or videos in the app for symbol boards' },
  { key: 'ndis_reporting', label: 'NDIS Reporting', description: 'Use communication data in NDIS plan reviews and reports' },
  { key: 'research', label: 'Research Participation', description: 'Contribute anonymised data to AAC research programs (optional)' },
];

const STATUS_CONFIG = {
  granted: { icon: CheckCircle2, label: 'Granted', badge: 'bg-success/10 text-success border-success/30' },
  denied: { icon: XCircle, label: 'Denied', badge: 'bg-destructive/10 text-destructive border-destructive/30' },
  pending: { icon: Clock, label: 'Pending', badge: 'bg-warning/10 text-warning border-warning/30' },
  withdrawn: { icon: XCircle, label: 'Withdrawn', badge: 'bg-muted text-muted-foreground border-border' },
};

export default function VocaConsent() {
  const { user } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState('');

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, display_name').eq('user_type', 'participant')
      .then(({ data }) => { setParticipants(data || []); if (data?.length) setSelectedPart(data[0].id); });
  }, []);

  useEffect(() => { if (selectedPart) fetchConsents(); }, [selectedPart]);

  async function fetchConsents() {
    setLoading(true);
    const { data } = await supabase.from('consent_records').select('*').eq('participant_id', selectedPart);
    setConsents(data || []);
    setLoading(false);
  }

  async function updateConsent(consentType, status) {
    setSaving(consentType);
    const existing = consents.find(c => c.consent_type === consentType);
    if (existing) {
      await supabase.from('consent_records').update({
        status, updated_at: new Date().toISOString(), updated_by: user?.id, updated_by_name: user?.email
      }).eq('id', existing.id);
      setConsents(prev => prev.map(c => c.consent_type === consentType ? { ...c, status } : c));
    } else {
      const { data } = await supabase.from('consent_records').insert({
        participant_id: selectedPart, consent_type: consentType, status,
        granted_at: status === 'granted' ? new Date().toISOString() : null,
        created_by: user?.id, created_at: new Date().toISOString(),
      }).select().single();
      if (data) setConsents(prev => [...prev, data]);
    }
    await logAction({ action: `CONSENT_${status.toUpperCase()}`, entity: 'consent_records', participantId: selectedPart, details: consentType, carerId: user?.id, carerEmail: user?.email });
    setSaving('');
  }

  function getConsentStatus(consentType) {
    return consents.find(c => c.consent_type === consentType)?.status || 'pending';
  }

  return (
    <Layout>
      <div className="page-pad max-w-4xl mx-auto animate-fade-in">
        <PageHeader
          icon={Shield}
          title="Consent Management"
          subtitle="Document informed consent per participant and data type"
          actions={
            <IOSSelect
              icon={Users}
              value={selectedPart}
              onChange={e => setSelectedPart(e.target.value)}
              options={participants.map(p => ({ value: p.id, label: p.full_name || p.display_name }))}
              className="min-w-[180px]"
            />
          }
        />

        {/* Legal callout */}
        <div className="callout mb-5">
          <div className="flex items-start gap-3">
            <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-foreground text-sm mb-1.5">Australian Privacy Act 1988 — Consent Requirements</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Under the Australian Privacy Principles (APPs), VocaLink Care must obtain informed, voluntary, and documented consent before collecting, using, or disclosing personal information about participants. All consent changes are logged with timestamp and carer identity.
              </p>
            </div>
          </div>
        </div>

        {/* Participant rights */}
        <div className="card-cl p-5 mb-5">
          <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em] mb-3 flex items-center gap-2">
            <Shield className="w-3 h-3 text-primary" /> Participant Rights
          </h2>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {[
              'Right to access their own data at any time',
              'Right to withdraw consent at any time without consequence',
              'Right to request deletion of their data',
              'Right to control their own communication tools',
              'Right to a support person when making decisions',
              'Right to make complaints to the NDIS Commission',
            ].map(right => (
              <div key={right} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                <p className="text-[13px] text-foreground">{right}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Consent items */}
        {loading ? (
          <div className="space-y-2.5">{[...Array(6)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : (
          <div className="space-y-2.5 ios-stagger">
            {CONSENT_TYPES.map(ct => {
              const status = getConsentStatus(ct.key);
              const config = STATUS_CONFIG[status];
              const Icon = config.icon;
              return (
                <div key={ct.key} className="card-cl ios-press p-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-card-elevated border border-border flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 ${status === 'granted' ? 'text-success' : status === 'denied' || status === 'withdrawn' ? 'text-destructive' : 'text-warning'}`} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground text-sm">{ct.label}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{ct.description}</p>
                        <Badge variant="outline" className={`mt-2 text-[10px] font-semibold uppercase ${config.badge}`}>
                          {config.label}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant={status === 'granted' ? 'default' : 'outline'}
                        onClick={() => updateConsent(ct.key, 'granted')}
                        disabled={saving === ct.key}
                        className="h-9 px-3 text-xs gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Grant
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateConsent(ct.key, 'withdrawn')}
                        disabled={saving === ct.key}
                        className={`h-9 px-3 text-xs gap-1 ${status === 'withdrawn' || status === 'denied' ? 'border-destructive/40 text-destructive' : ''}`}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Withdraw
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5 callout text-xs text-muted-foreground leading-relaxed">
          All consent changes are automatically logged in the Audit Log with timestamp and carer identity. Available to participants and their legal representatives on request per the Privacy Act 1988.
        </div>
      </div>
    </Layout>
  );
}