import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { DEMO_PARTICIPANTS } from '@/lib/demoData';
import Layout from '../components/vocalink/Layout';
import PageHeader from '@/components/vocalink/PageHeader';
import PageTransition from '@/components/vocalink/PageTransition';
import PullToRefresh from '@/components/vocalink/PullToRefresh';
import SwipeRow from '@/components/vocalink/SwipeRow';
import { SkeletonCard } from '@/components/vocalink/Shimmer';
import AddParticipantModal from '../components/vocalink/AddParticipantModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Users, Plus, Search, ChevronRight, FileText, Heart, ShieldCheck, Lock, Eye, BookOpen
} from 'lucide-react';

function ConfidentialityGate({ onAccept }) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="ios-card w-full max-w-md p-6 animate-ios-spring">
        {/* Icon */}
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-primary" strokeWidth={1.75} />
        </div>

        <h2 className="ios-title-1 text-foreground text-center mb-1">Confidentiality Notice</h2>
        <p className="ios-footnote text-center text-muted-foreground mb-5">NDIS Privacy &amp; Confidentiality</p>

        <div className="bg-muted/60 rounded-2xl px-4 py-4 mb-5 space-y-2.5 text-[13px] text-foreground/80 leading-relaxed">
          <p>The participant information you are about to access is <strong className="text-foreground">sensitive personal data</strong> protected under the:</p>
          <ul className="list-disc list-inside space-y-1 text-[12px] text-muted-foreground ml-1">
            <li>Australian Privacy Act 1988 (Cth)</li>
            <li>NDIS Act 2013 — Section 73N (privacy obligations)</li>
            <li>NDIS Code of Conduct</li>
          </ul>
          <p className="text-[12px] text-muted-foreground">You must only access participant records for legitimate care purposes. Unauthorised disclosure is a serious breach and may result in disciplinary or legal action.</p>
        </div>

        {/* Checkbox */}
        <label className="flex items-start gap-3 cursor-pointer mb-5 ios-press select-none">
          <div
            onClick={() => setChecked(v => !v)}
            className={`mt-0.5 w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${checked ? 'bg-primary border-primary' : 'border-border bg-card'}`}
          >
            {checked && (
              <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 14 14" fill="none">
                <path d="M2.5 7L5.5 10L11.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <span className="text-[13px] text-foreground leading-snug">
            I acknowledge my confidentiality obligations and confirm I am accessing this information for a legitimate care purpose.
          </span>
        </label>

        <button
          onClick={() => checked && onAccept()}
          className={`ios-press w-full h-12 rounded-2xl font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-all duration-200 ${checked ? 'bg-primary text-white shadow-[0_4px_16px_hsl(var(--primary)/0.3)]' : 'bg-muted text-muted-foreground cursor-not-allowed'}`}
        >
          <ShieldCheck className="w-4 h-4" />
          Continue to Participants
        </button>
      </div>
    </div>
  );
}

function ParticipantCard({ p, onClick }) {
  const initials = (p.full_name || p.display_name || 'P').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const name = p.full_name || p.display_name || 'Participant';
  const description = p.disability_type || 'NDIS Participant';
  const sub = [p.communication_level, p.ndis_number ? `NDIS ${p.ndis_number}` : null].filter(Boolean).join(' · ');

  return (
    <div
      onClick={() => onClick(p.id)}
      className="ios-card ios-press cursor-pointer group p-4 flex flex-col gap-3"
    >
      {/* Avatar + name row */}
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center text-foreground font-bold text-xl shrink-0 select-none">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-[16px] leading-snug truncate">{name}</p>
          <p className="text-[13px] text-muted-foreground truncate mt-0.5">{description}</p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors shrink-0" />
      </div>
      {/* Sub-line */}
      {sub ? (
        <p className="text-[11px] text-muted-foreground/70 font-mono truncate border-t border-border pt-2">{sub}</p>
      ) : (
        <div className="border-t border-border pt-2">
          <p className="text-[11px] text-muted-foreground/50 italic">Tap to view profile</p>
        </div>
      )}
    </div>
  );
}

export default function VocaParticipants() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [confidentialityAccepted, setConfidentialityAccepted] = useState(false);
  const navigate = useNavigate();
  const { user } = useVocaAuth();

  useEffect(() => {
    if (user?.isGuest) {
      setParticipants(DEMO_PARTICIPANTS);
      setLoading(false);
      return;
    }
    fetchParticipants();
    const channel = supabase.channel('participants-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchParticipants())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  async function fetchParticipants() {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .or('user_type.eq.participant,role.eq.participant')
      .order('full_name', { ascending: true });
    setParticipants(data || []);
    setLoading(false);
  }

  const filtered = participants.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || (p.full_name || '').toLowerCase().includes(q)
      || (p.ndis_number || '').includes(q)
      || (p.disability_type || '').toLowerCase().includes(q);
    return matchSearch;
  });

  const handleRefresh = async () => {
    if (user?.isGuest) {
      setParticipants(DEMO_PARTICIPANTS);
      return;
    }
    await fetchParticipants();
  };

  return (
    <Layout>
      {!confidentialityAccepted && (
        <ConfidentialityGate onAccept={() => setConfidentialityAccepted(true)} />
      )}
      <PullToRefresh onRefresh={handleRefresh} className="h-full">
      <PageTransition className="page-pad max-w-6xl mx-auto">
        <PageHeader
          icon={Users}
          title="Participants"
          subtitle={`${participants.length} participant${participants.length !== 1 ? 's' : ''}`}
          actions={user?.role === 'owner' && (
            <Button size="sm" className="gap-2 h-9" onClick={() => setShowAdd(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Participant
            </Button>
          )}
        />

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, NDIS number, or disability type"
            className="pl-8 h-10 text-sm bg-card"
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card-cl py-16 text-center">
            <div className="w-10 h-10 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-3">
              <Heart className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">No participants found</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-5">
              {search ? 'Try a different search term.' : 'Add your first participant to get started.'}
            </p>
            {!search && user?.role === 'owner' && (
              <Button size="sm" onClick={() => setShowAdd(true)} className="gap-2">
                <Plus className="w-3.5 h-3.5" /> Add Participant
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 ios-stagger">
            {filtered.map(p => (
              <SwipeRow
                key={p.id}
                actions={[
                  { label: 'Docs',  icon: BookOpen, color: '#0A84FF', onClick: () => navigate(`/documentations/${p.id}`) },
                  { label: 'View',  icon: Eye,      color: '#30D158', onClick: () => navigate(`/participants/${p.id}`) },
                ]}
              >
                <ParticipantCard p={p} onClick={id => navigate(`/participants/${id}`)} />
              </SwipeRow>
            ))}
          </div>
        )}
      </PageTransition>
      </PullToRefresh>

      {showAdd && (
        <AddParticipantModal
          onClose={() => setShowAdd(false)}
          onAdded={fetchParticipants}
        />
      )}
    </Layout>
  );
}