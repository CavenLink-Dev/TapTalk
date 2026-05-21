/**
 * VocaBusinessCompliance — central regulatory dashboard.
 * Surfaces NDIS provider obligations + a live view of worker compliance expiries.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import KPICard from '@/components/business/KPICard';
import { getOrInitBusinessId } from '@/lib/businessId';
import { ShieldCheck, AlertTriangle, CheckCircle2, ShieldAlert, FileWarning, Clock } from 'lucide-react';

function daysUntil(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

const OBLIGATIONS = [
  {
    title: 'NDIS Practice Standards',
    body: 'Maintain compliance with the four core modules: rights & responsibilities, governance, provision of supports, and the support environment.',
    icon: ShieldCheck,
  },
  {
    title: 'Worker Screening (DHS SA)',
    body: 'All workers in risk-assessed roles must hold a current NDIS Worker Screening clearance via DHS South Australia.',
    icon: ShieldAlert,
  },
  {
    title: 'Incident Reporting',
    body: 'Reportable incidents must be lodged with the NDIS Commission within 24 hours (5 days for full report).',
    icon: FileWarning,
  },
  {
    title: 'Restrictive Practices',
    body: 'Any regulated restrictive practice requires authorisation by the SA Senior Authorising Officer and a positive behaviour support plan.',
    icon: AlertTriangle,
  },
  {
    title: 'Privacy Act 1988',
    body: 'Protect participant personal and health information. Notify OAIC of eligible data breaches within 30 days.',
    icon: ShieldCheck,
  },
  {
    title: 'Audit Cadence',
    body: 'Registered providers undergo mid-term and renewal audits every 3 years via approved Quality Auditors.',
    icon: Clock,
  },
];

export default function VocaBusinessCompliance() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Worker
      .filter({ business_id: businessId }, '-created_date', 500)
      .then(r => { setWorkers(r || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [businessId]);

  const items = useMemo(() => {
    const out = [];
    workers.forEach(w => {
      const checks = [
        { label: 'NDIS Worker Screening', date: w.ndis_worker_screening_expiry },
        { label: 'First Aid', date: w.first_aid_expiry },
        { label: 'CPR', date: w.cpr_expiry },
        { label: 'Police Check', date: w.police_check_expiry },
        { label: 'WWCC', date: w.wwcc_expiry },
      ];
      checks.forEach(c => {
        const d = daysUntil(c.date);
        if (d !== null) out.push({ worker: w.full_name, ...c, days: d });
      });
    });
    return out.sort((a, b) => a.days - b.days);
  }, [workers]);

  const expired = items.filter(i => i.days < 0).length;
  const expiringSoon = items.filter(i => i.days >= 0 && i.days <= 30).length;
  const ok = items.filter(i => i.days > 30).length;

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-5xl mx-auto">
        <div className="mb-5">
          <h1 className="ios-large-title text-foreground">Compliance</h1>
          <p className="ios-footnote mt-1">NDIS Commission & SA regulatory obligations</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <KPICard label="Expired" value={loading ? '—' : expired} icon={AlertTriangle} tone="danger" />
          <KPICard label="Due ≤ 30 days" value={loading ? '—' : expiringSoon} icon={Clock} tone="warning" />
          <KPICard label="Current" value={loading ? '—' : ok} icon={CheckCircle2} tone="success" />
        </div>

        {/* Worker expiries */}
        <section className="ios-card overflow-hidden mb-6">
          <div className="px-4 py-3 hairline-b">
            <h2 className="text-[14px] font-bold text-foreground">Worker Certification Status</h2>
          </div>
          {items.length === 0 ? (
            <p className="ios-footnote px-4 py-6 text-center">
              No expiry dates recorded yet. Add expiries on each worker to track compliance.
            </p>
          ) : (
            items.map((c, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3 hairline-b last:border-b-0">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-foreground truncate">{c.worker}</p>
                  <p className="ios-caption">{c.label} · {c.date}</p>
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap
                  ${c.days < 0 ? 'bg-destructive/15 text-destructive'
                    : c.days <= 30 ? 'bg-warning/15 text-warning'
                    : 'bg-success/15 text-success'}`}>
                  {c.days < 0 ? `Expired ${Math.abs(c.days)}d ago` : `${c.days}d left`}
                </span>
              </div>
            ))
          )}
        </section>

        {/* Provider obligations */}
        <h2 className="text-[14px] font-bold text-foreground mb-3 px-1">Provider Obligations</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {OBLIGATIONS.map(({ title, body, icon: Icon }) => (
            <div key={title} className="ios-card px-4 py-3.5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(255,255,255,0.08)', border: '0.5px solid rgba(255,255,255,0.12)' }}>
                  <Icon className="w-4 h-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-foreground">{title}</p>
                  <p className="text-[12px] text-muted-foreground mt-1 leading-relaxed">{body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PageTransition>
    </BusinessLayout>
  );
}