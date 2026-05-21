/**
 * VocaBusinessWorkerDetail — single worker view.
 * Tabs: Overview, Availability & Leave.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import WorkerAvailabilityEditor from '@/components/business/WorkerAvailabilityEditor';
import { ArrowLeft, Mail, Phone, ShieldCheck } from 'lucide-react';

export default function VocaBusinessWorkerDetail() {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [tab, setTab] = useState('overview');

  const load = () => base44.entities.Worker.filter({ id }).then(r => setWorker(r?.[0] || null));

  useEffect(() => { load(); }, [id]);

  if (!worker) {
    return (
      <BusinessLayout>
        <div className="px-4 pt-6 max-w-3xl mx-auto">
          <p className="ios-footnote">Loading worker…</p>
        </div>
      </BusinessLayout>
    );
  }

  const initials = worker.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-3xl mx-auto">
        <Link to="/business/workers" className="ios-press inline-flex items-center gap-1.5 text-[12px] uppercase tracking-wider font-semibold text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-3.5 h-3.5" /> Workers
        </Link>

        {/* Hero */}
        <div className="ios-card flex items-center gap-4 px-4 py-4 mb-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-[15px] shrink-0 bg-muted">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-foreground text-[17px] truncate">{worker.full_name}</p>
            <p className="ios-caption">{worker.role_title || 'Support Worker'} · {worker.status?.replace('_', ' ')}</p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[12px] text-muted-foreground">
              {worker.email && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {worker.email}</span>}
              {worker.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {worker.phone}</span>}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="ios-segmented mb-5">
          <button onClick={() => setTab('overview')} aria-selected={tab === 'overview'} className="ios-segment">Overview</button>
          <button onClick={() => setTab('availability')} aria-selected={tab === 'availability'} className="ios-segment">Availability & Leave</button>
        </div>

        {tab === 'overview' && (
          <section className="ios-card p-5 space-y-3">
            <h3 className="text-[14px] font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Compliance Snapshot
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <Row label="Screening #" value={worker.ndis_worker_screening_number} />
              <Row label="Screening Expiry" value={worker.ndis_worker_screening_expiry} />
              <Row label="First Aid Expiry" value={worker.first_aid_expiry} />
              <Row label="CPR Expiry" value={worker.cpr_expiry} />
              <Row label="Police Check" value={worker.police_check_expiry} />
              <Row label="WWCC Expiry" value={worker.wwcc_expiry} />
            </div>
          </section>
        )}

        {tab === 'availability' && (
          <WorkerAvailabilityEditor worker={worker} onSaved={load} />
        )}
      </PageTransition>
    </BusinessLayout>
  );
}

function Row({ label, value }) {
  return (
    <div className="bg-muted/40 rounded-lg px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">{label}</p>
      <p className="text-[13px] font-semibold text-foreground mt-0.5">{value || '—'}</p>
    </div>
  );
}