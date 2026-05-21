import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/vocalink/Layout';
import { useVocaAuth } from '@/context/AuthContext';
import { DEMO_PARTICIPANTS } from '@/lib/demoData';
import supabase from '@/lib/supabaseClient';
import { Search, FileText, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';

function ParticipantDocCard({ p, onClick }) {
  const initials = (p.full_name || 'P').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <button
      onClick={() => onClick(p.id)}
      className="ios-card ios-press w-full flex items-center gap-4 px-4 py-3.5 text-left group"
    >
      <div className="w-11 h-11 rounded-2xl bg-muted flex items-center justify-center text-foreground font-bold text-base shrink-0 select-none">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground text-[15px] leading-snug truncate">{p.full_name}</p>
        <p className="text-[12px] text-muted-foreground truncate mt-0.5">{p.disability_type || 'NDIS Participant'}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0" />
    </button>
  );
}

export default function VocaDocumentations() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { user } = useVocaAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.isGuest) {
      setParticipants(DEMO_PARTICIPANTS);
      setLoading(false);
      return;
    }
    supabase.from('profiles').select('id, full_name, disability_type').or('user_type.eq.participant,role.eq.participant').order('full_name').then(({ data }) => {
      setParticipants(data || []);
      setLoading(false);
    });
  }, []);

  const filtered = participants.filter(p =>
    !search || p.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="page-pad max-w-2xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <FileText className="w-4.5 h-4.5 text-primary" />
            </div>
            <h1 className="ios-large-title text-foreground">Documentation</h1>
          </div>
          <p className="text-[13px] text-muted-foreground ml-12">Select a participant to manage their care records.</p>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search participants…"
            className="pl-9 h-10 text-sm bg-card"
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">No participants found</p>
          </div>
        ) : (
          <div className="space-y-2 ios-stagger">
            {filtered.map(p => (
              <ParticipantDocCard
                key={p.id}
                p={p}
                onClick={id => navigate(`/documentations/${id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}