/**
 * VocaBusinessDashboard — landing screen for NDIS Business Owners.
 * Shows the Business ID (for inviting workers), operational KPIs,
 * expiring compliance items, and quick actions.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import KPICard from '@/components/business/KPICard';
import PageTransition from '@/components/vocalink/PageTransition';
import { getOrInitBusinessId } from '@/lib/businessId';
import { haptics } from '@/lib/haptics';
import {
  Users, UserCog, ShieldAlert,
  Copy, Check, Plus, ChevronRight, Calendar, ShieldCheck, FileText, Settings
} from 'lucide-react';

function daysUntil(iso) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / 86400000);
}

export default function VocaBusinessDashboard() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);
  const [clients, setClients] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.BusinessClient.filter({ business_id: businessId }, '-created_date', 500).catch(() => []),
      base44.entities.Worker.filter({ business_id: businessId }, '-created_date', 500).catch(() => []),
    ]).then(([c, w]) => {
      setClients(c || []);
      setWorkers(w || []);
      setLoading(false);
    });
  }, [businessId]);

  const activeClients = clients.filter(c => c.status !== 'discharged').length;
  const activeWorkers = workers.filter(w => w.status === 'active').length;
  const pendingOnboarding = workers.filter(w => w.status === 'pending_onboarding').length;

  // Expiring compliance items (worker certs in next 60 days)
  const expiring = useMemo(() => {
    const out = [];
    workers.forEach(w => {
      const checks = [
        { label: 'Worker Screening', date: w.ndis_worker_screening_expiry },
        { label: 'First Aid', date: w.first_aid_expiry },
        { label: 'CPR', date: w.cpr_expiry },
        { label: 'Police Check', date: w.police_check_expiry },
        { label: 'WWCC', date: w.wwcc_expiry },
      ];
      checks.forEach(c => {
        const d = daysUntil(c.date);
        if (d !== null && d <= 60) out.push({ worker: w.full_name, ...c, days: d });
      });
    });
    return out.sort((a, b) => a.days - b.days).slice(0, 5);
  }, [workers]);

  const copyBusinessId = async () => {
    try {
      await navigator.clipboard.writeText(businessId);
      haptics.success();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {/* ignore */}
  };

  const businessName = profile?.business_name || profile?.legal_entity_name || 'your business';

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-5">
          <p className="ios-footnote uppercase tracking-wider font-semibold">Welcome back</p>
          <h1 className="ios-large-title text-foreground">{businessName}</h1>
          <p className="ios-footnote mt-1">
            {profile?.ndis_registered ? 'Registered NDIS Provider' : 'Unregistered Provider'} · ABN {profile?.abn || '—'}
          </p>
        </div>

        {/* Business ID card — used to invite workers */}
        <div
          className="ios-card px-4 py-4 mb-5 flex items-center gap-3"
          style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))' }}
        >
          <div className="flex-1 min-w-0">
            <p className="ios-caption">Your Business ID — share with workers to onboard</p>
            <p className="text-foreground font-mono font-bold text-[17px] tracking-wider mt-0.5">{businessId}</p>
          </div>
          <button
            onClick={copyBusinessId}
            className="ios-press h-10 px-4 rounded-xl flex items-center gap-2 text-[13px] font-semibold"
            style={{ background: 'rgba(255,255,255,0.10)', border: '0.5px solid rgba(255,255,255,0.14)', color: 'white' }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* KPI grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mb-5">
          <KPICard label="Active Clients" value={loading ? '—' : activeClients} hint={`${clients.length} total`} icon={Users} />
          <KPICard label="Active Workers" value={loading ? '—' : activeWorkers} hint={`${workers.length} total`} icon={UserCog} />
          <KPICard label="Pending Onboarding" value={loading ? '—' : pendingOnboarding} hint="Workers awaiting setup" icon={ShieldCheck} tone={pendingOnboarding ? 'warning' : 'neutral'} />
        </div>

        {/* Quick actions — owner-only operations */}
        <div className="mb-2 px-1">
          <p className="ios-footnote uppercase tracking-wider font-semibold">Owner tools</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
          <QuickAction to="/business/clients" icon={Users} label="Manage Clients" />
          <QuickAction to="/business/workers" icon={UserCog} label="Manage Workers" />
          <QuickAction to="/business/roster" icon={Calendar} label="Roster" />
          <QuickAction to="/business/documentations" icon={FileText} label="Documentations" />
          <QuickAction to="/business/compliance" icon={ShieldAlert} label="Compliance" />
          <QuickAction to="/business/settings" icon={Settings} label="Settings" />
        </div>

        {/* Expiring compliance */}
        <Panel
          title="Expiring Compliance"
          cta={{ to: '/business/compliance', label: 'Review' }}
        >
          {expiring.length === 0 ? (
            <p className="ios-footnote px-4 py-6 text-center">No items expiring in the next 60 days.</p>
          ) : (
            expiring.map((c, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3 hairline-b last:border-b-0">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-foreground truncate">{c.worker}</p>
                  <p className="ios-caption">{c.label} · {c.date}</p>
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${c.days < 0 ? 'bg-destructive/15 text-destructive' : c.days < 30 ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground'}`}>
                  {c.days < 0 ? 'Expired' : `${c.days}d`}
                </span>
              </div>
            ))
          )}
        </Panel>
      </PageTransition>
    </BusinessLayout>
  );
}

function QuickAction({ to, icon: Icon, label }) {
  return (
    <Link to={to} className="ios-press ios-card flex flex-col items-center justify-center gap-1.5 py-4 px-2 text-center">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-muted border border-border">
        <Icon className="w-4 h-4 text-foreground" strokeWidth={2} />
      </div>
      <p className="text-[12px] font-semibold text-foreground">{label}</p>
    </Link>
  );
}

function Panel({ title, cta, children }) {
  return (
    <section className="ios-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 hairline-b">
        <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
        {cta && (
          <Link to={cta.to} className="ios-press text-[12px] font-semibold text-primary flex items-center gap-0.5">
            {cta.label} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
      <div>{children}</div>
    </section>
  );
}