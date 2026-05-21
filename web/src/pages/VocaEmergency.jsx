import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { logAction } from '@/lib/auditLog';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Phone, Plus, Trash2, Bell, CheckCircle2, X, Users } from 'lucide-react';
import IOSSelect from '@/components/vocalink/IOSSelect';

export default function VocaEmergency() {
  const { user } = useVocaAuth();
  const [participants, setParticipants] = useState([]);
  const [selectedPart, setSelectedPart] = useState('');
  const [contacts, setContacts] = useState([]);
  const [phrases, setPhrases] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: '' });
  const [newPhrase, setNewPhrase] = useState('');

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, display_name').eq('user_type', 'participant')
      .then(({ data }) => { setParticipants(data || []); if (data?.length) setSelectedPart(data[0].id); });

    const alertCh = supabase.channel('emergency-alerts-page')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'emergency_alerts' }, payload => {
        setAlerts(prev => [{ ...payload.new, isNew: true }, ...prev]);
      }).subscribe();
    return () => supabase.removeChannel(alertCh);
  }, []);

  useEffect(() => {
    if (!selectedPart) return;
    fetchEmergencyData();
  }, [selectedPart]);

  async function fetchEmergencyData() {
    setLoading(true);
    const [{ data: c }, { data: p }, { data: a }] = await Promise.all([
      supabase.from('emergency_contacts').select('*').eq('participant_id', selectedPart),
      supabase.from('emergency_phrases').select('*').eq('participant_id', selectedPart),
      supabase.from('emergency_alerts').select('*').eq('participant_id', selectedPart).order('created_at', { ascending: false }).limit(20),
    ]);
    setContacts(c || []);
    setPhrases(p || []);
    setAlerts(a || []);
    setLoading(false);
  }

  async function addContact() {
    if (!newContact.name.trim() || !newContact.phone.trim()) return;
    const { data } = await supabase.from('emergency_contacts').insert({
      participant_id: selectedPart, ...newContact, created_at: new Date().toISOString()
    }).select().single();
    if (data) { setContacts(prev => [...prev, data]); setNewContact({ name: '', phone: '', relationship: '' }); }
    await logAction({ action: 'ADD_EMERGENCY_CONTACT', entity: 'emergency_contacts', participantId: selectedPart, carerId: user?.id, carerEmail: user?.email });
  }

  async function deleteContact(id) {
    await supabase.from('emergency_contacts').delete().eq('id', id);
    setContacts(prev => prev.filter(c => c.id !== id));
  }

  async function addPhrase() {
    if (!newPhrase.trim()) return;
    const { data } = await supabase.from('emergency_phrases').insert({
      participant_id: selectedPart, phrase: newPhrase.trim(), created_at: new Date().toISOString()
    }).select().single();
    if (data) { setPhrases(prev => [...prev, data]); setNewPhrase(''); }
  }

  async function deletePhrase(id) {
    await supabase.from('emergency_phrases').delete().eq('id', id);
    setPhrases(prev => prev.filter(p => p.id !== id));
  }

  async function resolveAlert(id) {
    await supabase.from('emergency_alerts').update({ resolved: true, resolved_at: new Date().toISOString() }).eq('id', id);
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));
  }

  const activeAlerts = alerts.filter(a => !a.resolved);

  return (
    <Layout>
      <div className="page-pad max-w-6xl mx-auto animate-fade-in">

        {/* Active alerts */}
        {activeAlerts.length > 0 && (
          <div className="mb-5 callout border-destructive bg-destructive/5 animate-glow">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-destructive rounded-md flex items-center justify-center shrink-0 animate-pulse">
                <AlertTriangle className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-destructive text-sm">
                  {activeAlerts.length} Active Emergency Alert{activeAlerts.length > 1 ? 's' : ''}
                </h2>
                <p className="text-muted-foreground text-xs">Participant has triggered an emergency phrase. Respond immediately.</p>
              </div>
            </div>
            <div className="space-y-2">
              {activeAlerts.map(alert => (
                <div key={alert.id} className="flex items-center justify-between bg-card border border-destructive/20 rounded-md p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-destructive">"{alert.phrase || 'Emergency'}"</p>
                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                      {new Date(alert.created_at).toLocaleString('en-AU')}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => resolveAlert(alert.id)}
                    className="gap-1.5 h-8 border-destructive/40 text-destructive hover:bg-destructive/10"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <PageHeader
          icon={AlertTriangle}
          title="Emergency"
          subtitle="Phrases, contacts, and alert history"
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

        <div className="grid lg:grid-cols-2 gap-4">
          {/* Emergency contacts */}
          <div className="card-cl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-destructive" />
              <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Emergency Contacts</h2>
            </div>
            <div className="p-4 space-y-2.5">
              {contacts.map(c => (
                <div key={c.id} className="ios-press flex items-center justify-between p-3 bg-card-elevated border border-border rounded-xl">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                      <Phone className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-foreground truncate">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {c.relationship} · <a href={`tel:${c.phone}`} className="text-primary hover:underline font-mono">{c.phone}</a>
                      </p>
                    </div>
                  </div>
                  <button onClick={() => deleteContact(c.id)} className="text-muted-foreground/60 hover:text-destructive transition-colors shrink-0 p-1.5 rounded-lg hover:bg-destructive/10">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {contacts.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-3">No emergency contacts added yet.</p>
              )}
              <div className="border-t border-border pt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input value={newContact.name} onChange={e => setNewContact(c => ({ ...c, name: e.target.value }))} placeholder="Contact name" className="h-9 text-sm" />
                  <Input value={newContact.phone} onChange={e => setNewContact(c => ({ ...c, phone: e.target.value }))} placeholder="Phone number" className="h-9 text-sm" type="tel" />
                </div>
                <div className="flex gap-2">
                  <Input value={newContact.relationship} onChange={e => setNewContact(c => ({ ...c, relationship: e.target.value }))} placeholder="Relationship (e.g. Parent)" className="h-9 text-sm flex-1" />
                  <Button size="sm" onClick={addContact} className="gap-1 h-9 shrink-0"><Plus className="w-3 h-3" /> Add</Button>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency phrases */}
          <div className="card-cl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-warning" />
              <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Emergency Phrases</h2>
            </div>
            <div className="p-4 space-y-2.5">
              <p className="text-[11px] text-muted-foreground bg-warning/5 border border-warning/20 rounded-md p-2.5 leading-relaxed">
                When a participant taps one of these phrases, an immediate real-time alert is sent to all assigned carers.
              </p>
              {phrases.map(p => (
                <div key={p.id} className="ios-press flex items-center justify-between p-3 bg-destructive/5 border border-destructive/20 rounded-xl">
                  <p className="text-[13px] font-semibold text-destructive">"{p.phrase}"</p>
                  <button onClick={() => deletePhrase(p.id)} className="text-destructive/50 hover:text-destructive transition-colors p-1.5 rounded-lg hover:bg-destructive/10">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {phrases.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-3">No emergency phrases configured.</p>
              )}
              <div className="flex gap-2 border-t border-border pt-3">
                <Input
                  value={newPhrase}
                  onChange={e => setNewPhrase(e.target.value)}
                  placeholder="e.g. I need help"
                  className="h-9 text-sm flex-1"
                  onKeyDown={e => e.key === 'Enter' && addPhrase()}
                />
                <Button size="sm" onClick={addPhrase} className="gap-1 h-9 shrink-0"><Plus className="w-3 h-3" /> Add</Button>
              </div>
            </div>
          </div>

          {/* Alert history */}
          <div className="lg:col-span-2 card-cl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-warning" />
                <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.1em]">Alert History</h2>
              </div>
              <Badge variant="outline" className="text-[10px] gap-1.5 bg-success/5 border-success/30 text-success font-semibold">
                <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" /> Live
              </Badge>
            </div>
            {alerts.length === 0 ? (
              <div className="text-center py-10">
                <CheckCircle2 className="w-8 h-8 text-success mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No emergency alerts recorded.</p>
              </div>
            ) : (
              <div className="divide-y divide-border max-h-64 overflow-y-auto">
                {alerts.map(alert => (
                  <div key={alert.id} className="flex items-center gap-3 px-4 py-3">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${alert.resolved ? 'bg-success' : 'bg-destructive animate-pulse'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">"{alert.phrase || 'Emergency phrase triggered'}"</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{new Date(alert.created_at).toLocaleString('en-AU')}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-semibold uppercase shrink-0 ${alert.resolved ? 'bg-success/10 text-success border-success/30' : 'bg-destructive/10 text-destructive border-destructive/30'}`}
                    >
                      {alert.resolved ? 'Resolved' : 'Active'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}