import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { DEMO_PARTICIPANTS, DEMO_GOALS, DEMO_ROUTINES, DEMO_COMMS, DEMO_BOARDS } from '@/lib/demoData';
import Layout from '../components/vocalink/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft, Calendar, Target, LayoutGrid,
  Edit3, Heart, User, CheckCircle2, Circle, FileText, Eye, EyeOff,
  ClipboardList, Upload, ChevronDown, ShieldAlert
} from 'lucide-react';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'goals', label: 'Goals' },
  { key: 'routines', label: 'Routines' },
  { key: 'shiftnotes', label: 'Shift Notes' },
  { key: 'documents', label: 'Documents' },
];

const DOC_CATEGORIES = [
  { key: 'behaviour_plan', label: 'Behaviour Support Plan' },
  { key: 'restrictive_practices', label: 'Restrictive Practices' },
  { key: 'ndis_plan', label: 'NDIS Plan' },
  { key: 'speech_pathology', label: 'Speech Pathology Reports' },
  { key: 'occupational_therapy', label: 'Occupational Therapy' },
  { key: 'psychology', label: 'Psychology Reports' },
  { key: 'medical', label: 'Medical / GP Reports' },
  { key: 'consent', label: 'Consent & Authorisations' },
  { key: 'other', label: 'Other Documents' },
];

function DetailRow({ label, value, href, mono, sensitive }) {
  const [revealed, setRevealed] = useState(false);

  if (sensitive && value) {
    return (
      <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border last:border-0">
        <span className="text-[10px] text-muted-foreground uppercase tracking-[0.08em] font-bold shrink-0 pt-0.5">
          {label}
        </span>
        <div className="flex items-center gap-2 min-w-0">
          {revealed ? (
            href ? (
              <a href={href} className={`text-[13px] text-primary font-medium text-right hover:underline truncate ${mono ? 'font-mono' : ''}`}>
                {value}
              </a>
            ) : (
              <span className={`text-[13px] text-foreground font-medium text-right truncate ${mono ? 'font-mono' : ''}`}>
                {value}
              </span>
            )
          ) : (
            <span className="text-[13px] text-muted-foreground tracking-widest select-none">••••••••</span>
          )}
          <button
            onClick={() => setRevealed(v => !v)}
            className="shrink-0 text-muted-foreground hover:text-primary transition-colors p-1 -mr-1"
            aria-label={revealed ? 'Hide' : 'Show'}
          >
            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border last:border-0">
      <span className="text-[10px] text-muted-foreground uppercase tracking-[0.08em] font-bold shrink-0 pt-0.5">
        {label}
      </span>
      {href ? (
        <a href={href} className={`text-[13px] text-primary font-medium text-right hover:underline truncate ${mono ? 'font-mono' : ''}`}>
          {value}
        </a>
      ) : (
        <span className={`text-[13px] text-foreground font-medium text-right truncate ${mono ? 'font-mono' : ''}`}>
          {value || '—'}
        </span>
      )}
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-2.5 px-2 rounded-md bg-card-elevated border border-border text-center min-w-0">
      <span className="text-lg font-bold tabular text-foreground leading-none">{value}</span>
      <span className="text-[10px] font-semibold text-muted-foreground mt-1 uppercase tracking-wider leading-tight">{label}</span>
    </div>
  );
}

export default function VocaParticipantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useVocaAuth();
  const isGuest = user?.isGuest;

  const [participant, setParticipant] = useState(null);
  const [goals, setGoals] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [comms, setComms] = useState([]);
  const [boards, setBoards] = useState([]);
  const [shiftNotes, setShiftNotes] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (isGuest) {
      const p = DEMO_PARTICIPANTS.find(p => p.id === id) || DEMO_PARTICIPANTS[0];
      setParticipant(p);
      setGoals(DEMO_GOALS.filter(g => g.participant_id === p.id));
      setRoutines(DEMO_ROUTINES.filter(r => r.participant_id === p.id));
      setComms(DEMO_COMMS.filter(c => c.participant_id === p.id));
      setBoards(DEMO_BOARDS.filter(b => b.participant_id === p.id));
      setLoading(false);
      return;
    }
    fetchAll();
  }, [id]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: p }, { data: g }, { data: r }, { data: c }, { data: b }, { data: sn }, { data: docs }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).single(),
      supabase.from('goals').select('*').eq('participant_id', id),
      supabase.from('routines').select('*').eq('participant_id', id),
      supabase.from('communication_logs').select('*').eq('participant_id', id).order('created_at', { ascending: false }).limit(30),
      supabase.from('boards').select('*').eq('participant_id', id),
      supabase.from('shifts').select('*').eq('participant_id', id).not('shift_notes', 'is', null).order('start_time', { ascending: false }).limit(50),
      supabase.from('participant_documents').select('*').eq('participant_id', id).order('created_at', { ascending: false }),
    ]);
    setParticipant(p);
    setGoals(g || []);
    setRoutines(r || []);
    setComms(c || []);
    setBoards(b || []);
    setShiftNotes(sn || []);
    setDocuments(docs || []);
    setLoading(false);
  }

  if (loading) return (
    <Layout>
      <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-4">
        <div className="h-8 w-40 bg-muted rounded animate-pulse" />
        <div className="h-44 rounded-xl bg-muted animate-pulse" />
        <div className="h-10 rounded-md bg-muted animate-pulse" />
        {[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
      </div>
    </Layout>
  );

  if (!participant) return (
    <Layout>
      <div className="p-8 text-center">
        <Heart className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-lg font-bold text-foreground">Participant not found</h2>
        <Button className="mt-4" onClick={() => navigate('/participants')}>Back to Participants</Button>
      </div>
    </Layout>
  );

  const initials = participant.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const age = participant.age || (participant.dob ? Math.floor((Date.now() - new Date(participant.dob)) / 31557600000) : null);
  const isMinor = age !== null && age < 18;
  const isActive = participant.status !== 'inactive';
  const achievedGoals = goals.filter(g => g.status === 'achieved').length;

  return (
    <Layout>
      <div className="page-pad max-w-5xl mx-auto animate-fade-in pb-nav-safe lg:pb-8">

        {/* Back */}
        <button
          onClick={() => navigate('/participants')}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-5 transition-colors group font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform duration-150" />
          All Participants
        </button>

        {/* Profile hero */}
        <div className="ios-card mb-5 overflow-hidden">
          {/* Top section: avatar + name */}
          <div className="flex items-center gap-4 p-5 pb-4">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-foreground font-bold text-2xl shrink-0 select-none">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[18px] font-bold text-foreground tracking-tight leading-snug">{participant.full_name}</h1>
                {isMinor && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-warning/15 text-warning border border-warning/30">
                    Minor
                  </span>
                )}
              </div>
              <p className="text-[13px] text-muted-foreground mt-0.5">{participant.disability_type || 'NDIS Participant'}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {participant.ndis_number && (
                  <span className="text-[11px] font-mono text-muted-foreground/70">{participant.ndis_number}</span>
                )}
                <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
                  isActive
                    ? 'bg-success/10 text-success border-success/30'
                    : 'bg-muted text-muted-foreground border-border'
                }`}>
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5 h-8 shrink-0">
              <Edit3 className="w-3 h-3" /> Edit
            </Button>
          </div>
          {/* Stats row */}
          <div className="grid grid-cols-4 border-t border-border">
            {[
              { label: 'Goals', value: goals.length },
              { label: 'Routines', value: routines.length },
              { label: 'Shift Notes', value: shiftNotes.length },
              { label: 'Docs', value: documents.length },
            ].map((s, i) => (
              <div key={s.label} className={`flex flex-col items-center justify-center py-3 ${i < 3 ? 'border-r border-border' : ''}`}>
                <span className="text-[17px] font-bold text-foreground tabular leading-none">{s.value}</span>
                <span className="text-[10px] font-semibold text-muted-foreground mt-1 uppercase tracking-wider">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs — underline style */}
        <div className="border-b border-border mb-5 flex gap-0 overflow-x-auto">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`relative px-4 py-2.5 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap
                ${activeTab === key ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {label}
              {activeTab === key && (
                <span className="absolute bottom-[-1px] left-2 right-2 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-4">

            {/* Minor notice banner */}
            {isMinor && (
              <div className="flex items-start gap-3 bg-warning/10 border border-warning/30 rounded-xl px-4 py-3">
                <ShieldAlert className="w-4 h-4 text-warning mt-0.5 shrink-0" />
                <p className="text-[12px] text-warning font-medium leading-relaxed">
                  This participant is under 18. In accordance with South Australian law and NDIS privacy obligations, personal contact details (email and phone) are not displayed. All contact should be directed to the participant's guardian.
                </p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Personal Details */}
              <div className="card-cl p-5">
                <h3 className="font-bold text-foreground flex items-center gap-2 mb-3 text-sm">
                  <User className="w-3.5 h-3.5 text-primary" /> Personal Details
                </h3>
                <DetailRow label="NDIS Number" value={participant.ndis_number} mono />
                <DetailRow label="Age" value={age ? `${age} years old` : null} />
                <DetailRow label="Date of Birth" value={participant.dob ? new Date(participant.dob).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : null} mono />
                <DetailRow label="Comms Level" value={participant.communication_level} />
                {!isMinor && (
                  <>
                    <DetailRow label="Email" value={participant.email} href={participant.email ? `mailto:${participant.email}` : null} sensitive />
                    <DetailRow label="Phone" value={participant.phone} href={participant.phone ? `tel:${participant.phone}` : null} mono sensitive />
                  </>
                )}
              </div>

              {/* Guardian & Emergency */}
              <div className="card-cl p-5">
                <h3 className="font-bold text-foreground flex items-center gap-2 mb-3 text-sm">
                  <Heart className="w-3.5 h-3.5 text-destructive" /> Guardian & Emergency
                </h3>
                <DetailRow label="Guardian" value={participant.guardian_name} />
                <DetailRow
                  label="Guardian Phone"
                  value={participant.guardian_phone}
                  href={participant.guardian_phone ? `tel:${participant.guardian_phone}` : null}
                  mono
                  sensitive
                />
                <DetailRow label="Guardian Email" value={participant.guardian_email} href={participant.guardian_email ? `mailto:${participant.guardian_email}` : null} sensitive />
              </div>
            </div>

            {/* Care & Support */}
            <div className="card-cl p-5">
              <h3 className="font-bold text-foreground flex items-center gap-2 mb-3 text-sm">
                <ClipboardList className="w-3.5 h-3.5 text-primary" /> Care & Support Summary
              </h3>
              <div className="grid sm:grid-cols-2 gap-x-8">
                <DetailRow label="Disability Type" value={participant.disability_type} />
                <DetailRow label="Support Level" value={participant.support_level} />
                <DetailRow label="Funding Type" value={participant.funding_type} />
                <DetailRow label="Plan Start" value={participant.plan_start ? new Date(participant.plan_start).toLocaleDateString('en-AU') : null} mono />
                <DetailRow label="Plan End" value={participant.plan_end ? new Date(participant.plan_end).toLocaleDateString('en-AU') : null} mono />
              </div>
              {participant.notes && (
                <div className="mt-4 pt-3 border-t border-border">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-[0.08em] font-bold mb-1.5">Support Notes</p>
                  <p className="text-[13px] text-foreground leading-relaxed">{participant.notes}</p>
                </div>
              )}
            </div>

          </div>
        )}

        {/* GOALS */}
        {activeTab === 'goals' && (
          <div className="space-y-3">
            {achievedGoals > 0 && (
              <div className="callout border-success bg-success/5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                <p className="text-[13px] font-semibold text-success">
                  {achievedGoals} goal{achievedGoals !== 1 ? 's' : ''} achieved
                </p>
              </div>
            )}
            {goals.length === 0 ? (
              <div className="card-cl py-16 text-center">
                <Target className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold text-foreground text-sm">No goals set</h3>
                <p className="text-xs text-muted-foreground mt-1">Add NDIS goals to track progress.</p>
              </div>
            ) : goals.map(g => (
              <div key={g.id} className="card-cl p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground text-sm">{g.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-1 capitalize">
                      {g.category?.replace('_', ' ')}
                      {g.target_date ? ` · Due ${new Date(g.target_date).toLocaleDateString('en-AU')}` : ''}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-semibold uppercase shrink-0 ${g.status === 'achieved'
                      ? 'bg-success/10 text-success border-success/30'
                      : 'bg-primary/10 text-primary border-primary/30'}`}
                  >
                    {g.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${g.status === 'achieved' ? 'bg-success' : 'bg-primary'}`}
                      style={{ width: `${g.progress || 0}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-foreground w-10 text-right tabular">{g.progress || 0}%</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ROUTINES */}
        {activeTab === 'routines' && (
          <div className="space-y-3">
            {routines.length === 0 ? (
              <div className="card-cl py-16 text-center">
                <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold text-foreground text-sm">No routines set up</h3>
                <p className="text-xs text-muted-foreground mt-1 mb-4">Create routines to support daily structure.</p>
                <Button asChild size="sm"><Link to="/routines">Go to Routine Builder</Link></Button>
              </div>
            ) : routines.map(r => (
              <div key={r.id} className="card-cl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    {r.is_active
                      ? <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      : <Circle className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <div>
                      <p className="font-semibold text-foreground text-sm">{r.name}</p>
                      <p className="text-[11px] text-muted-foreground">{r.time_of_day || 'Any time'}</p>
                    </div>
                  </div>
                  <Badge variant={r.is_active ? 'default' : 'secondary'} className="text-[10px] shrink-0">
                    {r.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {r.steps?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border">
                    {r.steps.map((s, i) => (
                      <span key={i} className="text-[11px] bg-card-elevated border border-border px-2 py-0.5 rounded text-muted-foreground font-medium">
                        <span className="font-mono text-primary mr-1">{i + 1}.</span>{s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* SHIFT NOTES */}
        {activeTab === 'shiftnotes' && (
          <div className="space-y-3">
            {shiftNotes.length === 0 ? (
              <div className="card-cl py-16 text-center">
                <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold text-foreground text-sm">No shift notes yet</h3>
                <p className="text-xs text-muted-foreground mt-1">Shift notes will appear here once workers complete a shift.</p>
              </div>
            ) : shiftNotes.map(s => (
              <div key={s.id} className="card-cl p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[12px] font-bold text-foreground">
                        {s.start_time ? new Date(s.start_time).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {s.start_time ? new Date(s.start_time).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' }) : ''}
                        {s.end_time ? ` – ${new Date(s.end_time).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })}` : ''}
                      </span>
                    </div>
                    {s.carer_name && (
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">{s.carer_name}</p>
                    )}
                  </div>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${
                    s.status === 'completed' ? 'bg-success/10 text-success border-success/30' : 'bg-muted text-muted-foreground border-border'
                  }`}>{s.status || 'completed'}</span>
                </div>
                {s.shift_notes && (
                  <p className="text-[13px] text-foreground/80 leading-relaxed line-clamp-3 border-t border-border pt-2 mt-1">
                    {s.shift_notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="space-y-4">
            <p className="text-[12px] text-muted-foreground">All NDIS-related documentation for this participant, organised by category.</p>
            {DOC_CATEGORIES.map(cat => {
              const catDocs = documents.filter(d => d.category === cat.key);
              return (
                <div key={cat.key} className="card-cl overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="font-semibold text-foreground text-[14px]">{cat.label}</span>
                      {catDocs.length > 0 && (
                        <span className="text-[11px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">{catDocs.length}</span>
                      )}
                    </div>
                    <button className="ios-press text-primary text-[12px] font-semibold flex items-center gap-1">
                      <Upload className="w-3 h-3" /> Upload
                    </button>
                  </div>
                  {catDocs.length === 0 ? (
                    <div className="px-4 py-4">
                      <p className="text-[12px] text-muted-foreground italic">No documents uploaded yet.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {catDocs.map(doc => (
                        <div key={doc.id} className="flex items-center gap-3 px-4 py-3 ios-press cursor-pointer hover:bg-accent/30 transition-colors">
                          <FileText className="w-4 h-4 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{doc.title || doc.file_name || 'Document'}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {doc.created_at ? new Date(doc.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                              {doc.uploaded_by ? ` · ${doc.uploaded_by}` : ''}
                            </p>
                          </div>
                          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/40 -rotate-90 shrink-0" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* BOARDS */}
        {activeTab === 'boards' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {boards.length === 0 ? (
              <div className="sm:col-span-2 card-cl py-16 text-center">
                <LayoutGrid className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold text-foreground text-sm">No boards configured</h3>
                <p className="text-xs text-muted-foreground mt-1 mb-4">Create AAC communication boards for this participant.</p>
                <Button asChild size="sm"><Link to="/boards">Go to Board Manager</Link></Button>
              </div>
            ) : boards.map(b => (
              <div key={b.id} className="card-cl p-4 cursor-pointer" onClick={() => navigate('/boards')}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm truncate">{b.name}</p>
                    <p className="text-[11px] text-muted-foreground">{b.cell_count || 0} symbols</p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-semibold uppercase tracking-wider ${b.is_active
                    ? 'bg-success/10 text-success border-success/30'
                    : 'bg-muted text-muted-foreground border-border'}`}
                >
                  {b.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}