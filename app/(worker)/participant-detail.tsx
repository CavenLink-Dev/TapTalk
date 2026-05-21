/**
 * app/(worker)/participant-detail.tsx
 * Port of VocaParticipantDetail.jsx — faithful visual + logic match
 *
 * Tabs: Overview | Goals | Routines | Shift Notes | Documents
 * Features: avatar + stats row, sensitive field reveal, minor protection banner,
 *           goal progress bars, routine steps, shift note history, doc categories
 */
import { Fonts, FontSize, Radius, Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const C = {
  bg:      '#0A0A0F',
  surface: 'rgba(28,28,35,0.95)',
  card:    'rgba(38,38,48,0.90)',
  border:  'rgba(255,255,255,0.09)',
  text:    '#FFFFFF',
  sub:     'rgba(235,235,245,0.60)',
  muted:   'rgba(235,235,245,0.30)',
  primary: '#0A84FF',
  green:   '#30D158',
  red:     '#FF453A',
  warning: '#FF9F0A',
};

const TABS = [
  { key: 'overview',   label: 'Overview'    },
  { key: 'goals',      label: 'Goals'       },
  { key: 'routines',   label: 'Routines'    },
  { key: 'shiftnotes', label: 'Shift Notes' },
  { key: 'documents',  label: 'Documents'   },
];

const DOC_CATEGORIES = [
  { key: 'behaviour_plan',          label: 'Behaviour Support Plan'  },
  { key: 'restrictive_practices',   label: 'Restrictive Practices'   },
  { key: 'ndis_plan',               label: 'NDIS Plan'               },
  { key: 'speech_pathology',        label: 'Speech Pathology Reports'},
  { key: 'occupational_therapy',    label: 'Occupational Therapy'    },
  { key: 'psychology',              label: 'Psychology Reports'      },
  { key: 'medical',                 label: 'Medical / GP Reports'    },
  { key: 'consent',                 label: 'Consent & Authorisations'},
  { key: 'other',                   label: 'Other Documents'         },
];

// ─── Sensitive detail row ─────────────────────────────────────────────────
function DetailRow({ label, value, sensitive, mono }: { label: string; value?: string | null; sensitive?: boolean; mono?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const display = value || '—';
  return (
    <View style={dr.row}>
      <Text style={dr.label}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
        <Text style={[dr.value, mono && { fontFamily: Fonts.regular }]} numberOfLines={1}>
          {sensitive && !revealed ? '••••••••' : display}
        </Text>
        {sensitive && !!value && (
          <TouchableOpacity onPress={() => setRevealed(v => !v)} style={{ padding: 4 }} accessibilityLabel={revealed ? 'Hide' : 'Show'}>
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={14} color={C.sub} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
const dr = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: C.border },
  label: { color: C.muted, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8, paddingTop: 2, flexShrink: 0 },
  value: { color: C.text, fontFamily: Fonts.medium, fontSize: 13, textAlign: 'right' },
});

// ─── Section card ─────────────────────────────────────────────────────────
function SectionCard({ title, icon, children }: { title: string; icon: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 0.5, borderColor: C.border, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Ionicons name={icon} size={14} color={C.primary} />
        <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 14 }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

export default function ParticipantDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [participant, setParticipant] = useState<any>(null);
  const [goals,       setGoals]       = useState<any[]>([]);
  const [routines,    setRoutines]    = useState<any[]>([]);
  const [shiftNotes,  setShiftNotes]  = useState<any[]>([]);
  const [documents,   setDocuments]   = useState<any[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [activeTab,   setActiveTab]   = useState('overview');

  useEffect(() => {
    if (!id) return;
    (async () => {
      const [{ data: p }, { data: g }, { data: r }, { data: sn }, { data: docs }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).single(),
        supabase.from('goals').select('*').eq('participant_id', id),
        supabase.from('routines').select('*').eq('participant_id', id),
        supabase.from('shifts').select('*').eq('participant_id', id).not('shift_notes', 'is', null).order('start_time', { ascending: false }).limit(50),
        supabase.from('participant_documents').select('*').eq('participant_id', id).order('created_at', { ascending: false }),
      ]);
      setParticipant(p);
      setGoals(g || []);
      setRoutines(r || []);
      setShiftNotes(sn || []);
      setDocuments(docs || []);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={C.primary} />
    </SafeAreaView>
  );

  if (!participant) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Ionicons name="heart-outline" size={40} color={C.sub} />
      <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 18, marginTop: 16 }}>Participant not found</Text>
      <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: C.primary, borderRadius: 12 }}>
        <Text style={{ color: '#FFFFFF', fontFamily: Fonts.semibold, fontSize: 15 }}>Go back</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );

  const name     = participant.full_name || 'Participant';
  const initials = name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const age      = participant.date_of_birth
    ? Math.floor((Date.now() - new Date(participant.date_of_birth).getTime()) / 31557600000)
    : null;
  const isMinor  = age !== null && age < 18;
  const achievedGoals = goals.filter(g => g.status === 'achieved').length;

  const stats = [
    { label: 'Goals', value: goals.length },
    { label: 'Routines', value: routines.length },
    { label: 'Shift Notes', value: shiftNotes.length },
    { label: 'Docs', value: documents.length },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Nav bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 44 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }} accessibilityRole="button">
          <Ionicons name="chevron-back" size={22} color={C.primary} />
          <Text style={{ color: C.primary, fontFamily: Fonts.regular, fontSize: 17 }}>Participants</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
        {/* Profile hero card */}
        <View style={{ backgroundColor: C.card, borderRadius: 16, borderWidth: 0.5, borderColor: C.border, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
            <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 24 }}>{initials}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 18, letterSpacing: -0.4 }}>{name}</Text>
                {isMinor && (
                  <View style={{ backgroundColor: `${C.warning}22`, borderWidth: 0.5, borderColor: `${C.warning}66`, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                    <Text style={{ color: C.warning, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase' }}>Minor</Text>
                  </View>
                )}
              </View>
              <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 13 }}>{participant.disability_type || 'NDIS Participant'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {participant.ndis_number && <Text style={{ color: C.muted, fontFamily: Fonts.regular, fontSize: 11 }}>{participant.ndis_number}</Text>}
                <View style={{ backgroundColor: `${C.green}22`, borderWidth: 0.5, borderColor: `${C.green}66`, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 }}>
                  <Text style={{ color: C.green, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase' }}>Active</Text>
                </View>
              </View>
            </View>
          </View>
          {/* Stats row */}
          <View style={{ flexDirection: 'row', borderTopWidth: 0.5, borderTopColor: C.border }}>
            {stats.map((s, i) => (
              <View key={s.label} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRightWidth: i < stats.length - 1 ? 0.5 : 0, borderRightColor: C.border }}>
                <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 17 }}>{s.value}</Text>
                <Text style={{ color: C.sub, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 }}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tab strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }} contentContainerStyle={{ gap: 0 }}>
          {TABS.map(t => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={{ paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: activeTab === t.key ? C.primary : 'transparent' }}
            >
              <Text style={{ color: activeTab === t.key ? C.text : C.sub, fontFamily: Fonts.semibold, fontSize: 13 }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── OVERVIEW ── */}
        {activeTab === 'overview' && (
          <>
            {isMinor && (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: `${C.warning}18`, borderWidth: 0.5, borderColor: `${C.warning}55`, borderRadius: 12, padding: 12 }}>
                <Ionicons name="shield-outline" size={16} color={C.warning} style={{ marginTop: 1 }} />
                <Text style={{ flex: 1, color: C.warning, fontFamily: Fonts.medium, fontSize: 12, lineHeight: 18 }}>
                  This participant is under 18. Contact details are hidden. Direct all contact to their guardian.
                </Text>
              </View>
            )}
            <View style={{ gap: 12 }}>
              <SectionCard title="Personal Details" icon="person-outline">
                <DetailRow label="NDIS Number" value={participant.ndis_number} mono />
                <DetailRow label="Age" value={age ? `${age} years old` : null} />
                <DetailRow label="Date of Birth" value={participant.date_of_birth ? new Date(participant.date_of_birth).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : null} mono />
                <DetailRow label="Comms Level" value={participant.communication_level} />
                {!isMinor && <>
                  <DetailRow label="Email" value={participant.email || (participant as any).preferred_email} sensitive />
                  <DetailRow label="Phone" value={participant.primary_contact_phone} mono sensitive />
                </>}
              </SectionCard>

              <SectionCard title="Guardian & Emergency" icon="heart-outline">
                <DetailRow label="Guardian" value={participant.primary_contact_name} />
                <DetailRow label="Guardian Phone" value={participant.primary_contact_phone} mono sensitive />
                <DetailRow label="Relationship" value={participant.primary_contact_relationship} />
              </SectionCard>

              <SectionCard title="Care & Support Summary" icon="clipboard-outline">
                <DetailRow label="Disability Type" value={participant.disability_type} />
                <DetailRow label="Fund Type" value={(participant as any).funding_type} />
              </SectionCard>
            </View>
          </>
        )}

        {/* ── GOALS ── */}
        {activeTab === 'goals' && (
          <View style={{ gap: 10 }}>
            {achievedGoals > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${C.green}18`, borderWidth: 0.5, borderColor: `${C.green}55`, borderRadius: 12, padding: 12 }}>
                <Ionicons name="checkmark-circle" size={16} color={C.green} />
                <Text style={{ color: C.green, fontFamily: Fonts.semibold, fontSize: 13 }}>{achievedGoals} goal{achievedGoals !== 1 ? 's' : ''} achieved</Text>
              </View>
            )}
            {goals.length === 0 && (
              <View style={{ alignItems: 'center', padding: 48, gap: 8 }}>
                <Ionicons name="flag-outline" size={36} color={C.sub} />
                <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 15 }}>No goals set</Text>
              </View>
            )}
            {goals.map(g => (
              <View key={g.id} style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: C.border, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 14 }}>{g.title}</Text>
                    <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11, marginTop: 2 }}>{(g.category || '').replace('_', ' ')}</Text>
                  </View>
                  <View style={{ backgroundColor: g.status === 'achieved' ? `${C.green}22` : `${C.primary}22`, borderWidth: 0.5, borderColor: g.status === 'achieved' ? C.green : C.primary, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ color: g.status === 'achieved' ? C.green : C.primary, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase' }}>{g.status}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1, height: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)', overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${g.progress || 0}%`, backgroundColor: g.status === 'achieved' ? C.green : C.primary, borderRadius: 999 }} />
                  </View>
                  <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 12, width: 36, textAlign: 'right' }}>{g.progress || 0}%</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── ROUTINES ── */}
        {activeTab === 'routines' && (
          <View style={{ gap: 10 }}>
            {routines.length === 0 && (
              <View style={{ alignItems: 'center', padding: 48, gap: 8 }}>
                <Ionicons name="calendar-outline" size={36} color={C.sub} />
                <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 15 }}>No routines set up</Text>
              </View>
            )}
            {routines.map(r => (
              <View key={r.id} style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: C.border, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={r.is_active ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={r.is_active ? C.green : C.sub} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 14 }}>{r.name || r.title}</Text>
                    <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11, marginTop: 2 }}>{r.time_of_day || 'Any time'}</Text>
                  </View>
                  <View style={{ backgroundColor: r.is_active ? `${C.green}22` : 'rgba(255,255,255,0.08)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ color: r.is_active ? C.green : C.sub, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase' }}>{r.is_active ? 'Active' : 'Inactive'}</Text>
                  </View>
                </View>
                {r.steps?.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, borderTopWidth: 0.5, borderTopColor: C.border, paddingTop: 8 }}>
                    {r.steps.map((step: string, i: number) => (
                      <View key={i} style={{ backgroundColor: C.surface, borderWidth: 0.5, borderColor: C.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                        <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11 }}><Text style={{ color: C.primary }}>{i + 1}. </Text>{step}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* ── SHIFT NOTES ── */}
        {activeTab === 'shiftnotes' && (
          <View style={{ gap: 10 }}>
            {shiftNotes.length === 0 && (
              <View style={{ alignItems: 'center', padding: 48, gap: 8 }}>
                <Ionicons name="clipboard-outline" size={36} color={C.sub} />
                <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 15 }}>No shift notes yet</Text>
              </View>
            )}
            {shiftNotes.map(s => (
              <View key={s.id} style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: C.border, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <View>
                    <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 13 }}>
                      {s.start_time ? new Date(s.start_time).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}
                    </Text>
                    <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11, fontVariant: ['tabular-nums'] }}>
                      {s.start_time ? new Date(s.start_time).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' }) : ''}
                      {s.end_time ? ` – ${new Date(s.end_time).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })}` : ''}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: `${C.green}22`, borderWidth: 0.5, borderColor: `${C.green}66`, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ color: C.green, fontFamily: Fonts.semibold, fontSize: 10, textTransform: 'uppercase' }}>{s.status || 'completed'}</Text>
                  </View>
                </View>
                {s.shift_notes && (
                  <Text style={{ color: 'rgba(235,235,245,0.80)', fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, borderTopWidth: 0.5, borderTopColor: C.border, paddingTop: 8 }} numberOfLines={3}>
                    {s.shift_notes}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* ── DOCUMENTS ── */}
        {activeTab === 'documents' && (
          <View style={{ gap: 10 }}>
            <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 12 }}>NDIS-related documentation organised by category.</Text>
            {DOC_CATEGORIES.map(cat => {
              const catDocs = documents.filter(d => d.category === cat.key);
              return (
                <View key={cat.key} style={{ backgroundColor: C.card, borderRadius: 14, borderWidth: 0.5, borderColor: C.border, overflow: 'hidden' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: catDocs.length > 0 ? 0.5 : 0, borderBottomColor: C.border }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="document-text-outline" size={14} color={C.sub} />
                      <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 14 }}>{cat.label}</Text>
                      {catDocs.length > 0 && (
                        <View style={{ backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                          <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11 }}>{catDocs.length}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  {catDocs.length === 0
                    ? <Text style={{ color: C.muted, fontFamily: Fonts.regular, fontSize: 12, fontStyle: 'italic', padding: 14 }}>No documents uploaded yet.</Text>
                    : catDocs.map(doc => (
                      <View key={doc.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 0.5, borderTopColor: C.border }}>
                        <Ionicons name="document-text-outline" size={16} color={C.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: C.text, fontFamily: Fonts.medium, fontSize: 13 }} numberOfLines={1}>{doc.title || doc.file_name || 'Document'}</Text>
                          <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 11 }}>{doc.created_at ? new Date(doc.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={14} color={C.muted} />
                      </View>
                    ))
                  }
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
