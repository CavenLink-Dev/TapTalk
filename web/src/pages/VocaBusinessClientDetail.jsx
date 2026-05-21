/**
 * VocaBusinessClientDetail — single client view with Documents tab.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import ClientDocumentsPanel from '@/components/business/ClientDocumentsPanel';
import { useVocaAuth } from '@/context/AuthContext';
import { ArrowLeft } from 'lucide-react';

export default function VocaBusinessClientDetail() {
  const { id } = useParams();
  const { user } = useVocaAuth();
  const [client, setClient] = useState(null);
  const [tab, setTab] = useState('overview');

  const load = () => base44.entities.BusinessClient.filter({ id }).then(r => setClient(r?.[0] || null));
  useEffect(() => { load(); }, [id]);

  if (!client) {
    return (
      <BusinessLayout>
        <div className="px-4 pt-6 max-w-3xl mx-auto">
          <p className="ios-footnote">Loading client…</p>
        </div>
      </BusinessLayout>
    );
  }

  return (
    <BusinessLayout>
      <PageTransition className="px-4 sm:px-6 pt-5 pb-28 max-w-3xl mx-auto">
        <Link to="/business/clients" className="ios-press inline-flex items-center gap-1.5 text-[12px] uppercase tracking-wider font-semibold text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-3.5 h-3.5" /> Clients
        </Link>

        <div className="ios-card px-4 py-4 mb-5">
          <p className="font-bold text-foreground text-[17px]">{client.full_name}</p>
          <p className="ios-caption mt-0.5">
            NDIS {client.ndis_number} · {client.plan_management_type?.replace('_', '-')}
          </p>
          {client.primary_disability && <p className="text-[12px] text-muted-foreground mt-0.5">{client.primary_disability}</p>}
        </div>

        <div className="ios-segmented mb-5">
          <button onClick={() => setTab('overview')} aria-selected={tab === 'overview'} className="ios-segment">Overview</button>
          <button onClick={() => setTab('documents')} aria-selected={tab === 'documents'} className="ios-segment">Documents</button>
        </div>

        {tab === 'overview' && (
          <section className="ios-card p-5 space-y-2 text-[13px]">
            <Row label="Date of Birth" value={client.date_of_birth} />
            <Row label="Primary Contact" value={client.primary_contact_name} />
            <Row label="Contact Phone" value={client.primary_contact_phone} />
            <Row label="Plan Start" value={client.plan_start_date} />
            <Row label="Plan End" value={client.plan_end_date} />
            <Row label="Allergies" value={client.allergies} />
            <Row label="Medications" value={client.medications} />
          </section>
        )}

        {tab === 'documents' && (
          <ClientDocumentsPanel
            client={client}
            currentUserEmail={user?.email}
            onUpdated={(c) => setClient(c)}
          />
        )}
      </PageTransition>
    </BusinessLayout>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-2 py-1.5">
      <span className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">{label}</span>
      <span className="text-[13px] font-semibold text-foreground text-right">{value || '—'}</span>
    </div>
  );
}