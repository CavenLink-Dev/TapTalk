/**
 * VocaBusinessWorkers — manage employed support workers.
 * Tracks NDIS Worker Screening + compliance expiries, employment type, rates.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import AddWorkerModal from '@/components/business/AddWorkerModal';
import InviteWorkerModal from '@/components/business/InviteWorkerModal';
import EmptyState from '@/components/business/EmptyState';
import { getOrInitBusinessId } from '@/lib/businessId';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import { UserCog, Plus, Search, AlertTriangle, CheckCircle2, Mail } from 'lucide-react';

function daysUntil(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export default function VocaBusinessWorkers() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);
  const businessName = profile?.business_name || profile?.legal_entity_name || 'your business';
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const load = () => {
    setLoading(true);
    base44.entities.Worker
      .filter({ business_id: businessId }, '-created_date', 500)
      .then(r => { setWorkers(r || []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(load, [businessId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter(w => {
      if (filter !== 'all' && w.status !== filter) return false;
      if (!q) return true;
      return (
        w.full_name?.toLowerCase().includes(q) ||
        w.role_title?.toLowerCase().includes(q) ||
        w.email?.toLowerCase().includes(q)
      );
    });
  }, [workers, query, filter]);

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="ios-large-title text-foreground">Workers</h1>
            <p className="ios-footnote mt-1">{workers.length} workers on your team</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setInviteOpen(true)} className="gap-2">
              <Mail className="w-4 h-4" /> Invite
            </Button>
            <Button onClick={() => setAddOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Add Worker
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search workers…" className="pl-9 h-10" />
          </div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 rounded-md px-3 text-sm border border-input bg-card">
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="pending_onboarding">Onboarding</option>
            <option value="on_leave">On leave</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>

        {loading ? (
          <p className="ios-footnote text-center py-10">Loading workers…</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title={workers.length === 0 ? 'No workers yet' : 'No matches'}
            description={workers.length === 0 ? 'Add your first support worker, then share your Business ID with them so they can sign in.' : 'Try a different search or filter.'}
            action={workers.length === 0 && (
              <Button onClick={() => setAddOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Add your first worker</Button>
            )}
          />
        ) : (
          <div className="space-y-2">
            {filtered.map(w => <WorkerRow key={w.id} worker={w} />)}
          </div>
        )}

        <AddWorkerModal open={addOpen} onClose={() => setAddOpen(false)} onCreated={load} businessId={businessId} />
        <InviteWorkerModal open={inviteOpen} onClose={() => setInviteOpen(false)} onInvited={load} businessId={businessId} businessName={businessName} />
      </PageTransition>
    </BusinessLayout>
  );
}

function WorkerRow({ worker }) {
  const checks = [
    { label: 'Screening', d: daysUntil(worker.ndis_worker_screening_expiry) },
    { label: 'First Aid', d: daysUntil(worker.first_aid_expiry) },
    { label: 'CPR', d: daysUntil(worker.cpr_expiry) },
    { label: 'Police', d: daysUntil(worker.police_check_expiry) },
    { label: 'WWCC', d: daysUntil(worker.wwcc_expiry) },
  ];
  const expiring = checks.filter(c => c.d !== null && c.d < 60);
  const expired = checks.filter(c => c.d !== null && c.d < 0);
  const initials = worker.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  const statusTone = {
    active: 'bg-success/15 text-success',
    invited: 'bg-primary/15 text-primary',
    pending_onboarding: 'bg-warning/15 text-warning',
    on_leave: 'bg-muted text-muted-foreground',
    terminated: 'bg-destructive/15 text-destructive',
  }[worker.status] || 'bg-muted text-muted-foreground';

  return (
    <Link to={`/business/workers/${worker.id}`} className="ios-press block ios-card px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-[13px]" style={{ background: 'rgba(255,255,255,0.08)', color: 'white', border: '0.5px solid rgba(255,255,255,0.12)' }}>
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-foreground truncate">{worker.full_name}</p>
              <p className="ios-caption">{worker.role_title || 'Support Worker'} · {worker.employment_type?.replace('_', '-')}</p>
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap ${statusTone}`}>
              {worker.status?.replace('_', ' ') || 'active'}
            </span>
          </div>
          {(worker.email || worker.phone) && (
            <p className="text-[12px] text-muted-foreground truncate mt-0.5">
              {worker.email}{worker.email && worker.phone ? ' · ' : ''}{worker.phone}
            </p>
          )}

          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {expired.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-destructive/15 text-destructive">
                <AlertTriangle className="w-3 h-3" /> {expired.length} expired
              </span>
            ) : expiring.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-warning/15 text-warning">
                <AlertTriangle className="w-3 h-3" /> {expiring.length} expiring
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-success/15 text-success">
                <CheckCircle2 className="w-3 h-3" /> Compliant
              </span>
            )}
            {worker.hourly_rate && (
              <span className="text-[10px] text-muted-foreground tabular">${Number(worker.hourly_rate).toFixed(2)}/hr</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}