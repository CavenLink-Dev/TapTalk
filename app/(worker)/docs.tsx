/**
 * app/(worker)/docs.tsx
 * Port of VocaParticipantDocs.jsx — documentation hub for a participant
 *
 * Features:
 *  • Expandable doc-type cards (Behaviour Incident, ABC Report, Case Note, Nutrition Log, General Note)
 *  • Participant hero header (initials, name, NDIS number)
 *  • Doc history section below entry cards
 *  • Supabase insert on save
 */
import { Fonts, Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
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

const DOC_TYPES = [
  { key: 'behaviour_incident', abbr: 'BI', label: 'Behaviour Incident Report',   desc: 'Record a behavioural incident including triggers, responses, and outcomes.',  color: C.red     },
  { key: 'abc_report',         abbr: 'ABC',label: 'ABC Report',                  desc: 'Antecedent–Behaviour–Consequence analysis to identify patterns.',               color: C.warning  },
  { key: 'case_note',          abbr: 'CN', label: 'Case Note / Progress Note',   desc: 'Document session observations, participant progress, and next steps.',          color: C.primary  },
  { key: 'nutrition_log',      abbr: 'NL', label: 'Nutrition Support Log',       desc: 'Track meals, hydration, dietary needs, and feeding support provided.',          color: C.green    },
  { key: 'general_note',       abbr: 'GN', label: 'General Note',                desc: 'A free-form note for any other relevant information or observations.',          color: C.sub      },
];

// ─── Simple form fields per doc type ──────────────────────────────────────
function DocForm({ docType, participantId, onSaved }: { docType: typeof DOC_TYPES[0]; participantId: string; onSaved: () => void }) {
  const profile = useAppStore(s => s.profile);
  const [note, setNote]   = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy]   = useState(false);

  const save = async () => {
    if (!note.trim()) return;
    setBusy(true);
    await supabase.from('support_notes').insert({
      participant_id: participantId,
      worker_id: profile?.id,
      note_type: docType.key,
      title: title.trim() || docType.label,
      content: note.trim(),
    });
    setNote(''); setTitle('');
    setBusy(false);
    onSaved();
  };

  return (
    <View style={{ gap: 10, paddingTop: 4 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: C.sub, fontFamily: Fonts.semibold, fontSize: 12 }}>Title (optional)</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={docType.label}
          placeholderTextColor={C.muted}
          style={df.input}
        />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ color: C.sub, fontFamily: Fonts.semibold, fontSize: 12 }}>Notes</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Enter your notes here…"
          placeholderTextColor={C.muted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={[df.input, { height: 100, paddingTop: 10 }]}
        />
      </View>
      <TouchableOpacity
        onPress={save}
        disabled={busy || !note.trim()}
        activeOpacity={0.85}
        style={[df.btn, (!note.trim() || busy) && { opacity: 0.5 }]}
      >
        {busy
          ? <ActivityIndicator color="#FFF" size="small" />
          : <Text style={df.btnLabel}>Save Entry</Text>
        }
      </TouchableOpacity>
    </View>
  );
}
const df = StyleSheet.create({
  input: { backgroundColor: 'rgba(20,20,25,0.85)', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.10)', borderRadius: 10, color: C.text, fontFamily: Fonts.regular, fontSize: 15, paddingHorizontal: 12, paddingVertical: 10 },
  btn: { height: 44, backgroundColor: C.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnLabel: { color: '#FFF', fontFamily: Fonts.semibold, fontSize: 15 },
});

// ─── Expandable doc card ──────────────────────────────────────────────────
function DocCard({ docType, participantId, onSaved }: { docType: typeof DOC_TYPES[0]; participantId: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 16, borderWidth: 0.5, borderColor: C.border, overflow: 'hidden' }}>
      <TouchableOpacity
        onPress={() => setOpen(v => !v)}
        activeOpacity={0.85}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}
      >
        <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: `${docType.color}55`, backgroundColor: `${docType.color}22`, flexShrink: 0 }}>
          <Text style={{ color: docType.color, fontFamily: Fonts.bold, fontSize: 12 }}>{docType.abbr}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 15, letterSpacing: -0.2 }}>{docType.label}</Text>
          <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17 }}>{docType.desc}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={C.sub} />
      </TouchableOpacity>
      {open && (
        <View style={{ borderTopWidth: 0.5, borderTopColor: C.border, padding: 14 }}>
          <DocForm docType={docType} participantId={participantId} onSaved={() => { setOpen(false); onSaved(); }} />
        </View>
      )}
    </View>
  );
}

// ─── History section ──────────────────────────────────────────────────────
function DocHistory({ participantId, refresh }: { participantId: string; refresh: number }) {
  const [entries, setEntries] = useState<any[]>([]);
  useEffect(() => {
    supabase.from('support_notes')
      .select('*')
      .eq('participant_id', participantId)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => setEntries(data || []));
  }, [participantId, refresh]);

  if (entries.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: C.muted, fontFamily: Fonts.semibold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>Recent Entries</Text>
      {entries.map(e => (
        <View key={e.id} style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: C.border, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 13 }}>{e.title || e.note_type}</Text>
            <Text style={{ color: C.muted, fontFamily: Fonts.regular, fontSize: 11 }}>
              {new Date(e.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}
            </Text>
          </View>
          <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19 }} numberOfLines={3}>{e.content}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────
export default function WorkerDocs() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [participant, setParticipant] = useState<any>(null);
  const [histRefresh, setHistRefresh] = useState(0);

  useEffect(() => {
    if (!id) return;
    supabase.from('profiles').select('id, full_name, disability_type, ndis_number').eq('id', id).single()
      .then(({ data }) => setParticipant(data));
  }, [id]);

  const initials = participant?.full_name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '—';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Nav */}
      <TouchableOpacity onPress={() => router.back()} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 16, height: 44 }}>
        <Ionicons name="chevron-back" size={22} color={C.primary} />
        <Text style={{ color: C.primary, fontFamily: Fonts.regular, fontSize: 17 }}>Documentation</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        {/* Participant hero */}
        {participant && (
          <View style={{ backgroundColor: C.card, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderWidth: 0.5, borderColor: C.border }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 18 }}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontFamily: Fonts.bold, fontSize: 17, letterSpacing: -0.3 }}>{participant.full_name}</Text>
              <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 12, marginTop: 2 }}>
                {participant.disability_type || 'NDIS Participant'}{participant.ndis_number ? ` · ${participant.ndis_number}` : ''}
              </Text>
            </View>
          </View>
        )}

        <Text style={{ color: C.muted, fontFamily: Fonts.semibold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>New Entry</Text>

        {/* Doc type cards */}
        {DOC_TYPES.map(dt => (
          <DocCard
            key={dt.key}
            docType={dt}
            participantId={id || ''}
            onSaved={() => setHistRefresh(v => v + 1)}
          />
        ))}

        {/* History */}
        {id && <DocHistory participantId={id} refresh={histRefresh} />}
      </ScrollView>
    </SafeAreaView>
  );
}
