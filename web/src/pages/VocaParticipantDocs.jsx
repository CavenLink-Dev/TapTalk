import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/vocalink/Layout';
import { useVocaAuth } from '@/context/AuthContext';
import { DEMO_PARTICIPANTS } from '@/lib/demoData';
import supabase from '@/lib/supabaseClient';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import BehaviourIncidentForm from '@/components/docs/BehaviourIncidentForm';
import ABCReportForm from '@/components/docs/ABCReportForm';
import CaseNoteForm from '@/components/docs/CaseNoteForm';
import NutritionLogForm from '@/components/docs/NutritionLogForm';
import GeneralNoteForm from '@/components/docs/GeneralNoteForm';
import DocHistory from '@/components/docs/DocHistory';

const DOC_TYPES = [
  {
    key: 'behaviour_incident',
    label: 'Behaviour Incident Report',
    description: 'Record a behavioural incident including triggers, responses, and outcomes.',
    color: 'bg-destructive/10 text-destructive border-destructive/25',
    iconBg: 'bg-destructive/10',
    iconColor: 'text-destructive',
    abbr: 'BI',
  },
  {
    key: 'abc_report',
    label: 'ABC Report',
    description: 'Antecedent–Behaviour–Consequence analysis to identify behavioural patterns.',
    color: 'bg-warning/10 text-warning border-warning/25',
    iconBg: 'bg-warning/10',
    iconColor: 'text-warning',
    abbr: 'ABC',
  },
  {
    key: 'case_note',
    label: 'Case Note / Progress Note',
    description: 'Document session observations, participant progress, and next steps.',
    color: 'bg-primary/10 text-primary border-primary/25',
    iconBg: 'bg-primary/10',
    iconColor: 'text-primary',
    abbr: 'CN',
  },
  {
    key: 'nutrition_log',
    label: 'Nutrition Support Log',
    description: 'Track meals, hydration, dietary needs, and feeding support provided.',
    color: 'bg-success/10 text-success border-success/25',
    iconBg: 'bg-success/10',
    iconColor: 'text-success',
    abbr: 'NL',
  },
  {
    key: 'general_note',
    label: 'General Note',
    description: 'A free-form note for any other relevant information or observations.',
    color: 'bg-muted text-muted-foreground border-border',
    iconBg: 'bg-muted',
    iconColor: 'text-muted-foreground',
    abbr: 'GN',
  },
];

function DocCard({ docType, participant, onSaved }) {
  const [open, setOpen] = useState(false);

  const FormComponent = {
    behaviour_incident: BehaviourIncidentForm,
    abc_report: ABCReportForm,
    case_note: CaseNoteForm,
    nutrition_log: NutritionLogForm,
    general_note: GeneralNoteForm,
  }[docType.key];

  return (
    <div className="ios-card overflow-hidden">
      {/* Header row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="ios-press w-full flex items-center gap-4 px-4 py-4 text-left"
      >
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-[13px] shrink-0 border ${docType.color}`}>
          {docType.abbr}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-[15px] leading-snug">{docType.label}</p>
          <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">{docType.description}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground/60 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Expandable form */}
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3 animate-fade-in">
          <FormComponent participant={participant} onSaved={() => { setOpen(false); onSaved(); }} />
        </div>
      )}
    </div>
  );
}

export default function VocaParticipantDocs() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useVocaAuth();
  const isGuest = user?.isGuest;

  const [participant, setParticipant] = useState(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  useEffect(() => {
    if (isGuest) {
      setParticipant(DEMO_PARTICIPANTS.find(p => p.id === id) || DEMO_PARTICIPANTS[0]);
      return;
    }
    supabase.from('profiles').select('id, full_name, disability_type, ndis_number').eq('id', id).single().then(({ data }) => setParticipant(data));
  }, [id]);

  const initials = participant?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '—';

  return (
    <Layout>
      <div className="page-pad max-w-2xl mx-auto animate-fade-in pb-nav-safe lg:pb-8">

        {/* Back */}
        <button
          onClick={() => navigate('/documentations')}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-5 transition-colors group font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform duration-150" />
          Documentation
        </button>

        {/* Participant hero */}
        {participant && (
          <div className="ios-card flex items-center gap-4 px-4 py-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-foreground font-bold text-lg shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-foreground text-[17px] leading-snug">{participant.full_name}</p>
              <p className="text-[12px] text-muted-foreground mt-0.5">{participant.disability_type || 'NDIS Participant'}{participant.ndis_number ? ` · ${participant.ndis_number}` : ''}</p>
            </div>
          </div>
        )}

        {/* Section label */}
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground/70 mb-3 px-1">New Entry</p>

        {/* Doc type cards */}
        <div className="space-y-3 mb-8">
          {DOC_TYPES.map(dt => (
            <DocCard
              key={dt.key}
              docType={dt}
              participant={participant}
              onSaved={() => setHistoryRefresh(v => v + 1)}
            />
          ))}
        </div>

        {/* History */}
        {participant && (
          <DocHistory participantId={id} refresh={historyRefresh} isGuest={isGuest} />
        )}
      </div>
    </Layout>
  );
}