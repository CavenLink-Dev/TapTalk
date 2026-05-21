/**
 * app/(practitioner)/aap.tsx
 * Port of VocaLinkAAP.jsx — live mirror of participant's TapTalk data
 *
 * Features:
 *  • Live Supabase realtime subscription for phrases, routines, goals, comms
 *  • Sections: Phrases | Routines | NDIS Goals | Communication Log
 *  • Guardian/practitioner view modes
 *  • NDIS trust strip
 *  • Sign out button
 *  • Dark liquid-glass canvas (AuthBackground)
 */
import AuthBackground from '@/components/AuthBackground';
import { Fonts } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const C = {
  text:    '#FFFFFF',
  sub:     'rgba(235,235,245,0.65)',
  muted:   'rgba(235,235,245,0.35)',
  card:    'rgba(38,38,48,0.88)',
  border:  'rgba(255,255,255,0.09)',
  primary: '#0A84FF',
  purple:  '#BF5AF2',
  green:   '#30D158',
  orange:  '#FF9F0A',
  red:     '#FF375F',
};

// ─── Time-ago helper ──────────────────────────────────────────────────────
function timeAgo(iso?: string | null) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

// ─── Section component ────────────────────────────────────────────────────
function Section({
  icon, title, count, accent, empty, children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string; count: number; accent: string;
  empty: string; children: React.ReactNode;
}) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 18, borderWidth: 0.5, borderColor: C.border, overflow: 'hidden' }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 0.5, borderBottomColor: C.border }}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: `${accent}22`, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={16} color={accent} />
        </View>
        <Text style={{ color: C.text, fontFamily: Fonts.semibold, fontSize: 15, flex: 1, letterSpacing: -0.2 }}>{title}</Text>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 12 }}>{count}</Text>
        </View>
      </View>
      {count === 0
        ? <Text style={{ color: C.muted, fontFamily: Fonts.regular, fontSize: 13, fontStyle: 'italic', padding: 14, lineHeight: 19 }}>{empty}</Text>
        : <View>{children}</View>
      }
    </View>
  );
}

// ─── Row inside a section ─────────────────────────────────────────────────
function Row({ title, subtitle, trailing, accent }: { title: string; subtitle?: string | null; trailing?: string; accent: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 0.5, borderTopColor: C.border }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: accent, flexShrink: 0 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: C.text, fontFamily: Fonts.medium, fontSize: 14 }} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 12 }} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {trailing ? <Text style={{ color: C.muted, fontFamily: Fonts.regular, fontSize: 12 }}>{trailing}</Text> : null}
    </View>
  );
}

// ─── Data fetching ────────────────────────────────────────────────────────
async function fetchParticipantData(userId: string) {
  const [phrases, routines, goals, comms] = await Promise.all([
    supabase.from('phrases').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(20),
    supabase.from('routines').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(20),
    supabase.from('goals').select('*').eq('participant_id', userId).order('updated_at', { ascending: false }).limit(20),
    supabase.from('communication_logs').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
  ]);
  return {
    phrases:        phrases.data || [],
    routines:       routines.data || [],
    goals:          goals.data || [],
    communications: comms.data || [],
  };
}

// ─── Main screen ──────────────────────────────────────────────────────────
export default function AAPScreen() {
  const profile   = useAppStore(s => s.profile);
  const session   = useAppStore(s => s.session);
  const clearStore = useAppStore(s => s.clearStore);

  // Resolve which participant to show:
  // guardian → linked participant, practitioner → first participant they have access to
  const targetId = useMemo(() => {
    if (!profile) return null;
    const p = profile as any;
    return p.linked_participant_id || session?.user.id || null;
  }, [profile, session]);

  const [data, setData]     = useState({ phrases: [] as any[], routines: [] as any[], goals: [] as any[], communications: [] as any[] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!targetId) { setLoading(false); return; }
    fetchParticipantData(targetId).then(d => { setData(d); setLoading(false); });
    // Realtime
    const ch = supabase.channel('aap-mirror')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'phrases',            filter: `user_id=eq.${targetId}` }, () => fetchParticipantData(targetId).then(setData))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'routines',           filter: `user_id=eq.${targetId}` }, () => fetchParticipantData(targetId).then(setData))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals',              filter: `participant_id=eq.${targetId}` }, () => fetchParticipantData(targetId).then(setData))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'communication_logs', filter: `user_id=eq.${targetId}` }, () => fetchParticipantData(targetId).then(setData))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [targetId]);

  const isGuardian  = (profile as any)?.role === 'guardian';
  const personLabel = isGuardian
    ? ((profile as any)?.dependent_name || 'your dependent')
    : (profile?.full_name?.split(' ')[0] || 'you');

  const signOut = async () => {
    await supabase.auth.signOut();
    clearStore();
    router.replace('/(auth)/welcome');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <AuthBackground variant="mesh" />
      <View style={StyleSheet.absoluteFill}>
        <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.50)' }} />
      </View>

      {/* Sign out top-right */}
      <SafeAreaView style={{ position: 'absolute', top: 0, right: 0, zIndex: 30 }} edges={['top']}>
        <TouchableOpacity
          onPress={signOut}
          style={{ margin: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(118,118,128,0.28)', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={20} color={C.text} />
        </TouchableOpacity>
      </SafeAreaView>

      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={{ maxWidth: 720, alignSelf: 'center', width: '100%', padding: 20, paddingBottom: 40, gap: 14 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={{ paddingTop: 16, paddingBottom: 12, gap: 6 }}>
            <Text style={{ color: C.muted, fontFamily: Fonts.semibold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
              {isGuardian ? 'Guardian view' : 'Welcome back'}
            </Text>
            <Text style={{ fontFamily: Fonts.heavy, fontSize: 36, letterSpacing: -1 }}>
              <Text style={{ color: C.text }}>Tap</Text>
              <Text style={{ color: C.primary }}>T</Text>
              <Text style={{ color: '#5A6EFF' }}>a</Text>
              <Text style={{ color: C.purple }}>l</Text>
              <Text style={{ color: C.red }}>k</Text>
              <Text style={{ color: C.text }}> AAP</Text>
            </Text>
            <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 15, letterSpacing: -0.2 }}>
              Live activity from {personLabel}'s TapTalk device.
            </Text>

            {/* NDIS trust strip */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, backgroundColor: `${C.green}18`, borderWidth: 0.5, borderColor: `${C.green}55`, borderRadius: 10, padding: 10 }}>
              <Ionicons name="shield-checkmark" size={14} color={C.green} />
              <Text style={{ color: C.green, fontFamily: Fonts.semibold, fontSize: 12, letterSpacing: -0.1 }}>
                Private · NDIS-compliant · Read-only mirror
              </Text>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator color={C.primary} style={{ marginTop: 40 }} />
          ) : !targetId ? (
            <View style={{ backgroundColor: `${C.orange}18`, borderWidth: 0.5, borderColor: `${C.orange}55`, borderRadius: 14, padding: 16, gap: 6 }}>
              <Text style={{ color: C.orange, fontFamily: Fonts.semibold, fontSize: 14 }}>No participant linked yet</Text>
              <Text style={{ color: C.sub, fontFamily: Fonts.regular, fontSize: 13 }}>
                A support coordinator needs to link your account to a TapTalk participant before data appears here.
              </Text>
            </View>
          ) : (
            <>
              <Section icon="mic-outline" title="Phrases" count={data.phrases.length} accent={C.primary} empty="No saved phrases yet. TapTalk phrases will show up here as they're added.">
                {data.phrases.slice(0, 8).map(p => (
                  <Row key={p.id} title={p.text || p.phrase || p.title || 'Phrase'} subtitle={p.category || p.tag} trailing={p.used_count ? `×${p.used_count}` : timeAgo(p.updated_at || p.created_at)} accent={C.primary} />
                ))}
              </Section>

              <Section icon="list-outline" title="Routines" count={data.routines.length} accent={C.purple} empty="No routines created yet.">
                {data.routines.slice(0, 8).map(r => (
                  <Row key={r.id} title={r.title || r.name || 'Routine'} subtitle={r.description || (r.steps?.length ? `${r.steps.length} steps` : null)} trailing={timeAgo(r.updated_at || r.created_at)} accent={C.purple} />
                ))}
              </Section>

              <Section icon="flag-outline" title="NDIS Goals" count={data.goals.length} accent={C.green} empty="No goals being tracked yet.">
                {data.goals.slice(0, 8).map(g => (
                  <Row key={g.id} title={g.title || g.goal || 'Goal'} subtitle={g.category || g.support_category} trailing={g.progress != null ? `${Math.round(g.progress)}%` : timeAgo(g.updated_at)} accent={C.green} />
                ))}
              </Section>

              <Section icon="chatbubble-outline" title="Communication Log" count={data.communications.length} accent={C.orange} empty="No logged communications yet.">
                {data.communications.slice(0, 8).map(c => (
                  <Row key={c.id} title={c.message || c.note || c.content || 'Entry'} subtitle={c.with_whom || c.recipient || c.channel} trailing={timeAgo(c.created_at)} accent={C.orange} />
                ))}
              </Section>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
