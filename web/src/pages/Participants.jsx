import { useEffect, useState } from 'react';
import supabase from '@/lib/supabaseClient';
import TopBar from '@/components/layout/TopBar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Users, Plus, Search, Phone, Mail, Calendar, Edit, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const NDIS_STATUSES = ['active', 'review_due', 'inactive', 'new'];

export default function Participants() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', date_of_birth: '', ndis_number: '', disability_type: '', primary_carer: '', phone: '', ndis_status: 'active' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchParticipants();
    const sub = supabase
      .channel('participants-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchParticipants())
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  const fetchParticipants = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'participant').order('full_name');
    setParticipants(data || []);
    setLoading(false);
  };

  const saveParticipant = async () => {
    setSaving(true);
    await supabase.from('profiles').insert({ ...form, role: 'participant', created_at: new Date().toISOString() });
    setSaving(false);
    setShowAdd(false);
    setForm({ full_name: '', email: '', date_of_birth: '', ndis_number: '', disability_type: '', primary_carer: '', phone: '', ndis_status: 'active' });
    fetchParticipants();
  };

  const filtered = participants.filter(p =>
    p.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.email?.toLowerCase().includes(search.toLowerCase()) ||
    p.ndis_number?.includes(search)
  );

  const statusColor = (s) => ({
    active: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400',
    review_due: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400',
    inactive: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    new: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
  }[s] || 'bg-gray-100 text-gray-600');

  return (
    <div className="flex-1 overflow-auto">
      <TopBar title="Participants" subtitle="Manage your NDIS participant profiles" />
      <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search participants..." className="pl-9 h-9" />
          </div>
          <Button size="sm" className="gap-1.5 h-9" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" /> Add Participant
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: participants.length, color: 'text-primary' },
            { label: 'Active', value: participants.filter(p => p.ndis_status === 'active').length, color: 'text-green-600' },
            { label: 'Review Due', value: participants.filter(p => p.ndis_status === 'review_due').length, color: 'text-yellow-600' },
            { label: 'New', value: participants.filter(p => p.ndis_status === 'new').length, color: 'text-blue-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-card border border-border/50 rounded-xl p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="h-48 bg-card border border-border/50 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <Users className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No participants found</p>
            <Button size="sm" className="mt-4" onClick={() => setShowAdd(true)}>Add your first participant</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(p => (
              <Card key={p.id} className="card-hover border-border/50">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full ndis-gradient flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {p.full_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground text-sm">{p.full_name}</p>
                        <p className="text-xs text-muted-foreground">{p.disability_type || 'Communication disability'}</p>
                      </div>
                    </div>
                    <Badge className={`text-[10px] h-5 ${statusColor(p.ndis_status)}`}>
                      {p.ndis_status?.replace('_', ' ') || 'Active'}
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    {p.ndis_number && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">NDIS:</span> {p.ndis_number}
                      </div>
                    )}
                    {p.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3" /> {p.email}
                      </div>
                    )}
                    {p.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" /> {p.phone}
                      </div>
                    )}
                    {p.date_of_birth && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" /> DOB: {format(new Date(p.date_of_birth), 'd MMM yyyy')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <Link to={`/boards?participant=${p.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full h-7 text-xs">Boards</Button>
                    </Link>
                    <Link to={`/routines?participant=${p.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full h-7 text-xs">Routines</Button>
                    </Link>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <Edit className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Participant Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Participant</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            {[
              { field: 'full_name', label: 'Full Name', placeholder: 'e.g. Alex Johnson' },
              { field: 'email', label: 'Email Address', placeholder: 'participant@example.com', type: 'email' },
              { field: 'ndis_number', label: 'NDIS Number', placeholder: '43000XXXXX' },
              { field: 'date_of_birth', label: 'Date of Birth', type: 'date' },
              { field: 'disability_type', label: 'Primary Disability / Communication Need', placeholder: 'e.g. Autism, ALS, Cerebral Palsy' },
              { field: 'phone', label: 'Contact Phone', placeholder: '04XX XXX XXX' },
            ].map(({ field, label, placeholder, type }) => (
              <div key={field}>
                <label className="text-xs font-medium text-foreground block mb-1">{label}</label>
                <Input type={type || 'text'} placeholder={placeholder} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} className="h-9 text-sm" />
              </div>
            ))}
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">NDIS Status</label>
              <select value={form.ndis_status} onChange={e => setForm(f => ({ ...f, ndis_status: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                {NDIS_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <p className="text-[10px] text-muted-foreground bg-muted/50 rounded-lg p-2">
              Participant data is protected under the Australian Privacy Act 1988. Access is restricted to assigned carers only.
            </p>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 h-9" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button className="flex-1 h-9" onClick={saveParticipant} disabled={saving || !form.full_name}>
                {saving ? 'Saving...' : 'Add Participant'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}