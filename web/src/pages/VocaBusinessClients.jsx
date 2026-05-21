/**
 * VocaBusinessClients — full participant (NDIS client) management.
 * Search, filter, add, status indicators, plan utilisation bars.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import AddClientModal from '@/components/business/AddClientModal';
import EmptyState from '@/components/business/EmptyState';
import { getOrInitBusinessId } from '@/lib/businessId';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import { Users, Plus, Search } from 'lucide-react';

function aud(n) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(n || 0);
}

export default function VocaBusinessClients() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [addOpen, setAddOpen] = useState(false);

  const load = () => {
    setLoading(true);
    base44.entities.BusinessClient
      .filter({ business_id: businessId }, '-created_date', 500)
      .then(r => { setClients(r || []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(load, [businessId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter(c => {
      if (filter !== 'all' && c.status !== filter) return false;
      if (!q) return true;
      return (
        c.full_name?.toLowerCase().includes(q) ||
        c.ndis_number?.includes(q) ||
        c.primary_disability?.toLowerCase().includes(q)
      );
    });
  }, [clients, query, filter]);

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="ios-large-title text-foreground">Clients</h1>
            <p className="ios-footnote mt-1">{clients.length} participants on your books</p>
          </div>
          <Button onClick={() => setAddOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Client
          </Button>
        </div>

        {/* Search + filter */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, NDIS number, or diagnosis…"
              className="pl-9 h-10"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-10 rounded-md px-3 text-sm border border-input bg-card"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="discharged">Discharged</option>
          </select>
        </div>

        {loading ? (
          <p className="ios-footnote text-center py-10">Loading clients…</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title={clients.length === 0 ? 'No clients yet' : 'No matches'}
            description={clients.length === 0 ? 'Add your first NDIS participant to start managing care, rostering, and billing.' : 'Try a different search or filter.'}
            action={clients.length === 0 && (
              <Button onClick={() => setAddOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Add your first client</Button>
            )}
          />
        ) : (
          <div className="space-y-2">
            {filtered.map(c => <ClientRow key={c.id} client={c} />)}
          </div>
        )}

        <AddClientModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onCreated={load}
          businessId={businessId}
        />
      </PageTransition>
    </BusinessLayout>
  );
}

function ClientRow({ client }) {
  const used = Number(client.funding_used || 0);
  const total = Number(client.total_funding || 0);
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  const statusTone = {
    active: 'bg-success/15 text-success',
    on_hold: 'bg-warning/15 text-warning',
    discharged: 'bg-muted text-muted-foreground',
  }[client.status] || 'bg-muted text-muted-foreground';

  return (
    <Link to={`/business/clients/${client.id}`} className="ios-press block ios-card px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-foreground truncate">{client.full_name}</p>
          <p className="ios-caption mt-0.5">
            NDIS {client.ndis_number} · {client.plan_management_type?.replace('_', '-')}
          </p>
          {client.primary_disability && (
            <p className="text-[12px] text-muted-foreground mt-0.5 truncate">{client.primary_disability}</p>
          )}
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${statusTone}`}>
          {client.status?.replace('_', ' ') || 'active'}
        </span>
      </div>

      {total > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
            <span>Plan utilisation</span>
            <span className="tabular">{aud(used)} / {aud(total)}</span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct > 85 ? '#FF9F0A' : '#30D158', transition: 'width 600ms cubic-bezier(0.32,0.72,0,1)' }} />
          </div>
        </div>
      )}
    </Link>
  );
}