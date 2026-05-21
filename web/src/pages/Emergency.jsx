import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Heart, Phone, AlertTriangle, Plus, Zap, Bell, Shield } from 'lucide-react';
import { format } from 'date-fns';

export default function Emergency() {
  const [alerts, setAlerts] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedP, setSelectedP] = useState(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', phone: '', relationship: '', is_primary: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchParticipants();
    fetchAlerts();

    // Real-time emergency subscription
    const sub = supabase
      .channel('emergency-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'communication_logs', filter: "type=eq.emergency" }, payload => {
        setAlerts(a => [{ ...payload.new, isNew: true }, ...a]);
        // Browser notification
        if (Notification.permission === 'granted') {
          new Notification('🚨 Emergency Alert — VocaLink Care', {
            body: `Participant tapped emergency phrase: ${payload.new?.content || 'HELP'}`,
            icon: '/favicon.ico',
          });
        }
      })
      .subscribe();

    if (Notification.permission === 'default') Notification.requestPermission();

    return () => supabase.removeChannel(sub);
  }, []);

  useEffect(() => {
    if (selectedP) fetchContacts(selectedP.id);
  }, [selectedP]);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'participant');
    setParticipants(data || []);
    if (data?.length) setSelectedP(data[0]);
  };

  const fetchAlerts = async () => {
    const { data } = await supabase.from('communication_logs').select('*, profiles(full_name)').eq('type', 'emergency').order('created_at', { ascending: false }).limit(20);
    setAlerts(data || []);
  };

  const fetchContacts = async (participantId) => {
    const { data } = await supabase.from('emergency_contacts').select('*').eq('participant_id', participantId).order('is_primary', { ascending: false });
    setContacts(data || []);
  };

  const saveContact = async () => {
    setSaving(true);
    await supabase.from('emergency_contacts').insert({ ...contactForm, participant_id: selectedP.id });
    setSaving(false);
    setShowAddContact(false);
    setContactForm({ name: '', phone: '', relationship: '', is_primary: false });
    fetchContacts(selectedP.id);
  };

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Emergency Management" subtitle="Real-time emergency alerts and contact management" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">

        {/* Live Alert Banner */}
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
              <Bell className="w-5 h-5 text-red-600 animate-pulse-soft" />
            </div>
            <div>
              <p className="font-semibold text-red-700 dark:text-red-400 text-sm">Emergency Monitoring Active</p>
              <p className="text-xs text-red-600/70 dark:text-red-400/60 flex items-center gap-1">
                <Zap className="w-3 h-3" /> Real-time alerts enabled — you'll be notified immediately if a participant taps an emergency phrase
              </p>
            </div>
          </div>
          <Badge className="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 text-xs">Live</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Alert Feed */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                Emergency Alerts
                {alerts.length > 0 && <Badge variant="destructive" className="text-xs h-5">{alerts.length}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-80 overflow-y-auto">
              {alerts.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Shield className="w-10 h-10 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">No emergency alerts</p>
                  <p className="text-xs mt-1">You'll be notified immediately if any arise</p>
                </div>
              ) : alerts.map((alert, i) => (
                <div key={alert.id || i} className={`flex items-start gap-3 px-5 py-3 border-b border-border/30 last:border-0 ${alert.isNew ? 'bg-red-50 dark:bg-red-950/20' : ''}`}>
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center flex-shrink-0">
                    <Heart className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-destructive">{alert.content || 'EMERGENCY'}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {alert.profiles?.full_name || 'Participant'} · {alert.created_at ? format(new Date(alert.created_at), 'd MMM yyyy, HH:mm') : '—'}
                    </p>
                  </div>
                  {alert.isNew && <Badge variant="destructive" className="text-[10px] h-4 animate-pulse-soft">NEW</Badge>}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Emergency Contacts */}
          <Card className="border-border/50">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" />
                Emergency Contacts
              </CardTitle>
              <div className="flex items-center gap-2">
                <select value={selectedP?.id || ''} onChange={e => setSelectedP(participants.find(p => p.id === e.target.value))} className="h-7 rounded-md border border-input bg-background px-2 text-xs">
                  {participants.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                </select>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setShowAddContact(true)}>
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {contacts.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  <Phone className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="text-xs">No emergency contacts for this participant</p>
                  <Button size="sm" variant="outline" className="mt-3 text-xs h-7" onClick={() => setShowAddContact(true)}>Add Contact</Button>
                </div>
              ) : contacts.map(c => (
                <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                    {c.name?.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{c.name}</p>
                      {c.is_primary && <Badge className="bg-primary/10 text-primary text-[9px] h-4">Primary</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{c.relationship} · {c.phone}</p>
                  </div>
                  <a href={`tel:${c.phone}`}>
                    <Button size="icon" className="h-8 w-8 bg-green-600 hover:bg-green-700">
                      <Phone className="w-3.5 h-3.5" />
                    </Button>
                  </a>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showAddContact} onOpenChange={setShowAddContact}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Emergency Contact</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            {[
              { field: 'name', label: 'Full Name', placeholder: 'e.g. Jane Smith' },
              { field: 'phone', label: 'Phone Number', placeholder: '04XX XXX XXX' },
              { field: 'relationship', label: 'Relationship', placeholder: 'e.g. Parent, Support Worker' },
            ].map(({ field, label, placeholder }) => (
              <div key={field}>
                <label className="text-xs font-medium block mb-1">{label}</label>
                <Input value={contactForm[field]} onChange={e => setContactForm(f => ({ ...f, [field]: e.target.value }))} placeholder={placeholder} className="h-9" />
              </div>
            ))}
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={contactForm.is_primary} onChange={e => setContactForm(f => ({ ...f, is_primary: e.target.checked }))} className="rounded" />
              <span className="text-xs font-medium">Primary emergency contact</span>
            </label>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAddContact(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={saveContact} disabled={saving || !contactForm.name || !contactForm.phone}>
                {saving ? 'Saving...' : 'Add Contact'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}