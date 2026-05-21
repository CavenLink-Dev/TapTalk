/**
 * VocaBusinessProfiles — owner-only directory of every Supabase profile
 * across both VocaLink and CavenLink. Read-only.
 * Supabase RLS is the authoritative gate; this view simply requests the table.
 */
import { useEffect, useMemo, useState } from 'react';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import Shimmer from '@/components/vocalink/Shimmer';
import { Input } from '@/components/ui/input';
import { listProfiles } from '@/lib/cavenlink';
import { Search, Users, Shield, AlertTriangle } from 'lucide-react';

const ROLES = [
  { value: 'all', label: 'All' },
  { value: 'participant', label: 'Participants' },
  { value: 'guardian', label: 'Guardians' },
  { value: 'support_worker', label: 'Workers' },
  { value: 'owner', label: 'Owners' },
];

const TONE = {
  participant: 'bg-primary/15 text-primary',
  guardian: 'bg-warning/15 text-warning',
  support_worker: 'bg-success/15 text-success',
  owner: 'bg-accent text-accent-foreground',
};

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function VocaBusinessProfiles() {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const { data, error } = await listProfiles({ search: query, role });
      if (cancelled) return;
      setProfiles(data);
      setError(error?.message || null);
      setLoading(false);
    }, 200); // debounce search
    return () => { cancelled = true; clearTimeout(t); };
  }, [query, role]);

  const counts = useMemo(() => {
    const c = { participant: 0, guardian: 0, support_worker: 0, owner: 0 };
    profiles.forEach(p => { if (c[p.role] != null) c[p.role]++; });
    return c;
  }, [profiles]);

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-4xl mx-auto">
        <div className="mb-5">
          <h1 className="ios-large-title text-foreground">Profiles</h1>
          <p className="ios-footnote mt-1">
            Every account in the shared CavenLink + VocaLink database. Access governed by Supabase RLS.
          </p>
        </div>

        {/* NDIS notice */}
        <div className="ios-card flex items-start gap-3 px-4 py-3 mb-4 border-l-4 border-l-primary">
          <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Personal info shown here is covered by the <strong className="text-foreground">NDIS Code of Conduct</strong> and the
            Australian Privacy Principles. Only access details required for your role.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search name, email, NDIS #…"
              className="pl-9 h-10"
            />
          </div>
          <select
            value={role}
            onChange={e => setRole(e.target.value)}
            className="h-10 rounded-md px-3 text-sm border border-input bg-card"
          >
            {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>

        {/* Counts */}
        {!loading && profiles.length > 0 && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            {ROLES.filter(r => r.value !== 'all').map(r => (
              <div key={r.value} className="ios-card px-3 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">{r.label}</p>
                <p className="text-[18px] font-bold tabular text-foreground mt-0.5">{counts[r.value] ?? 0}</p>
              </div>
            ))}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-2">{[0,1,2,3].map(i => <Shimmer key={i} className="h-16 rounded-2xl" />)}</div>
        ) : error ? (
          <div className="ios-card p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-bold text-foreground">Couldn't load profiles</p>
              <p className="text-[12px] text-muted-foreground mt-1">{error}</p>
              <p className="text-[11px] text-muted-foreground mt-2">
                Most likely cause: Supabase Row Level Security on <code>profiles</code> denies the current account. Sign in as an owner.
              </p>
            </div>
          </div>
        ) : profiles.length === 0 ? (
          <div className="ios-card py-12 px-6 text-center">
            <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
            <p className="ios-title-2 text-foreground">No profiles match</p>
            <p className="ios-footnote mt-1">Try a different filter or search term.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {profiles.map(p => <ProfileRow key={p.id} profile={p} />)}
          </div>
        )}
      </PageTransition>
    </BusinessLayout>
  );
}

function ProfileRow({ profile }) {
  const initials = (profile.full_name || profile.email || '?')
    .split(/[\s@]/).filter(Boolean).map(s => s[0]).join('').toUpperCase().slice(0, 2);
  const tone = TONE[profile.role] || 'bg-muted text-muted-foreground';
  return (
    <div className="ios-card px-4 py-3 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center font-bold text-[13px] shrink-0">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-foreground truncate">{profile.full_name || '(no name)'}</p>
        <p className="ios-caption truncate">
          {profile.email || profile.id?.slice(0, 8)}
          {profile.ndis_number ? ` · NDIS ${profile.ndis_number}` : ''}
          {profile.dependent_name ? ` · Guardian of ${profile.dependent_name}` : ''}
          {profile.business_name ? ` · ${profile.business_name}` : ''}
        </p>
      </div>
      <div className="text-right shrink-0">
        <span className={`inline-flex h-6 px-2 items-center rounded-full text-[10px] font-bold uppercase tracking-wider ${tone}`}>
          {(profile.role || 'unknown').replace('_', ' ')}
        </span>
        <p className="text-[10px] text-muted-foreground mt-1 tabular">{fmt(profile.created_at)}</p>
      </div>
    </div>
  );
}