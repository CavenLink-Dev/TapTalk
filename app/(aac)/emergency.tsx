import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import SymbolImage from '@/components/SymbolImage';
import { CRISIS_NUMBERS } from '@/constants/data';
import { FontSize, MIN_TOUCH_TARGET, Radius, Spacing, MaxFontScale } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { showActionSheet } from '@/lib/actionSheet';
import { useAppStore } from '@/store/appStore';
import { EmergencyContact } from '@/types/database';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type IoniconName = keyof typeof Ionicons.glyphMap;

const QUICK_EMERGENCY_PHRASES: { label: string; action: (() => void) | null; icon: IoniconName; color: string }[] = [
  { label: 'Call 000',                   action: () => Linking.openURL('tel:000'),  icon: 'call',          color: '#FF3B30' },
  { label: 'I need help NOW',            action: null,                              icon: 'alert-circle',  color: '#b91c1c' },
  { label: 'I am in pain',               action: null,                              icon: 'medkit',        color: '#0369a1' },
  { label: 'I feel unsafe',              action: null,                              icon: 'warning',       color: '#d97706' },
  { label: 'I need the toilet',          action: null,                              icon: 'water',         color: '#0891b2' },
  { label: 'Call my support worker',     action: null,                              icon: 'people',        color: '#5E5CE6' },
  { label: 'I am having a seizure',      action: null,                              icon: 'flash',         color: '#7c3aed' },
  { label: 'I cannot breathe',           action: null,                              icon: 'fitness',       color: '#dc2626' },
  { label: 'I am lost',                  action: null,                              icon: 'location',      color: '#16a34a' },
  { label: 'I need my medication',       action: null,                              icon: 'medical',       color: '#0284c7' },
  { label: 'I want to go home',          action: null,                              icon: 'home',          color: '#059669' },
  { label: 'Please be quiet',            action: null,                              icon: 'volume-mute',   color: '#6b7280' },
];

type ThemeColors = ReturnType<typeof useTheme>['colors'];

function createThemed(colors: ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.emergencyLight },
    header: { backgroundColor: colors.emergency },
    title: { color: colors.white },
    helpBig: { color: colors.white },
    subtitle: { color: 'rgba(255,255,255,0.85)' },
    tripleZero: { backgroundColor: colors.emergency },
    tripleZeroText: { color: colors.white },
    tripleZeroSubtext: { color: 'rgba(255,255,255,0.9)' },
    sectionTitle: { color: colors.text },
    phraseCard: { backgroundColor: colors.white },
    noContacts: { backgroundColor: colors.white },
    noContactsText: { color: colors.textMuted },
    contactCard: { backgroundColor: colors.white },
    contactAvatar: { backgroundColor: colors.primary },
    contactInitial: { color: colors.white },
    contactName: { color: colors.text },
    contactRelation: { color: colors.textMuted },
    contactPhone: { color: colors.secondary },
    callBadge: { backgroundColor: colors.primary },
    callBadgeText: { color: colors.white },
    crisisCard: { backgroundColor: colors.white },
    crisisLabel: { color: colors.text },
    crisisNumber: { color: colors.secondary },
    medicalCard: { backgroundColor: colors.white },
    medicalText: { color: colors.text },
    medicalNote: { color: colors.textMuted },
  });
}

const urgentShadow = Platform.OS === 'web'
  ? { boxShadow: '0 4px 8px rgba(0,0,0,0.30)' }
  : {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  };

const cardShadow = Platform.OS === 'web'
  ? { boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }
  : {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  };

export default function EmergencyScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const session = useAppStore((s) => s.session);
  const speak = useAppStore((s) => s.speak);
  const profile = useAppStore((s) => s.profile);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);

  const loadContacts = useCallback(async () => {
    if (!session?.user.id) return;
    const { data } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', session.user.id)
      .order('is_primary', { ascending: false });
    if (data) setContacts(data as EmergencyContact[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => { loadContacts(); }, [loadContacts]);

  const callNumber = (phone: string, name: string) => {
    showActionSheet({
      title: `Call ${name}`,
      message: phone,
      options: [
        { label: 'Call', onPress: () => Linking.openURL(`tel:${phone}`) },
        { label: 'Cancel', style: 'cancel' },
      ],
    });
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]} edges={['bottom', 'left', 'right']}>
      <NavBar title="Emergency" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Header - big HELP banner */}
        <View style={[styles.header, themed.header]}>
          <Ionicons name="medkit" size={64} color={colors.white} />
          <Text style={[styles.helpBig, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >HELP</Text>
          <Text style={[styles.subtitle, themed.subtitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {profile?.full_name ? `${profile.full_name} needs help` : 'I need help right now'}
          </Text>
        </View>

        {/* Triple Zero - big red button */}
        <TouchableOpacity
          style={[styles.tripleZero, themed.tripleZero]}
          onPress={() => Linking.openURL('tel:000')}
          accessibilityRole="button"
          accessibilityLabel="Call triple zero - emergency services"
          accessibilityHint="Calls 000 emergency services immediately"
        >
          <SymbolImage word="telephone" fallbackIcon="call" fallbackColor={colors.white} size={56} />
          <Text style={[styles.tripleZeroText, themed.tripleZeroText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Call 000</Text>
          <Text style={[styles.tripleZeroSubtext, themed.tripleZeroSubtext]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Emergency Services</Text>
        </TouchableOpacity>

        {/* Quick phrases — large, text-only tiles that work offline and in distress */}
        <Text style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Tell people quickly</Text>
        <FlatList
          data={QUICK_EMERGENCY_PHRASES}
          numColumns={2}
          keyExtractor={(item) => item.label}
          scrollEnabled={false}
          accessibilityRole="list"
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.phraseCard, themed.phraseCard, { borderColor: item.color }]}
              onPress={() => {
                speak(item.label);
                if (item.action) item.action();
              }}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityHint="Double tap to speak this phrase aloud"
            >
              <Ionicons name={item.icon} size={36} color={item.color} accessible={false} importantForAccessibility="no-hide-descendants" />
              <Text style={[styles.phraseText, { color: item.color }]}
                maxFontSizeMultiplier={1.2}
              >{item.label}</Text>
            </TouchableOpacity>
          )}
        />

        {/* Emergency contacts */}
        <Text style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >My Emergency Contacts</Text>
        {loading ? (
        <View style={{ padding: 24, gap: 12 }}>
          {[0,1,2,3,4].map(i => <CardRowSkeleton key={i} />)}
        </View>
      ) : contacts.length === 0 ? (
          <View style={[styles.noContacts, themed.noContacts]}>
            <Text style={[styles.noContactsText, themed.noContactsText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              No emergency contacts saved. Go to Settings → Support Network to add them.
            </Text>
          </View>
        ) : (
          contacts.map((contact) => (
            <TouchableOpacity
              key={contact.id}
              style={[styles.contactCard, themed.contactCard]}
              onPress={() => callNumber(contact.phone, contact.name)}
              accessibilityRole="button"
              accessibilityLabel={`Call ${contact.name}`}
              accessibilityHint={contact.relationship ?? undefined}
            >
              <View style={[styles.contactAvatar, themed.contactAvatar]}>
                <Text style={[styles.contactInitial, themed.contactInitial]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                  {contact.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactName, themed.contactName]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{contact.name}</Text>
                <Text style={[styles.contactRelation, themed.contactRelation]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{contact.relationship}</Text>
                <Text style={[styles.contactPhone, themed.contactPhone]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{contact.phone}</Text>
              </View>
              <View style={[styles.callBadge, themed.callBadge]}>
                <Text style={[styles.callBadgeText, themed.callBadgeText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Call</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Crisis lines */}
        <Text style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Support Lines</Text>
        {CRISIS_NUMBERS.map((line) => (
          <TouchableOpacity
            key={line.label}
            style={[styles.crisisCard, themed.crisisCard]}
            onPress={() => callNumber(line.number, line.label)}
            accessibilityRole="button"
            accessibilityLabel={`Call ${line.label} on ${line.number}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Ionicons name={line.icon as IoniconName} size={20} color={line.color} accessible={false} importantForAccessibility="no-hide-descendants" />
              <Text style={[styles.crisisLabel, themed.crisisLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{line.label}</Text>
            </View>
            <Text style={[styles.crisisNumber, themed.crisisNumber]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{line.number}</Text>
          </TouchableOpacity>
        ))}

        {/* Medical info */}
        {(profile?.full_name) && (
          <View style={[styles.medicalCard, themed.medicalCard]}>
            <Text style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >My Information</Text>
            <Text style={[styles.medicalText, themed.medicalText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Name: {profile.full_name}</Text>
            {profile.ndis_number && (
              <Text style={[styles.medicalText, themed.medicalText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >NDIS: {profile.ndis_number}</Text>
            )}
            <Text style={[styles.medicalNote, themed.medicalNote]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              Show this screen to first responders.
            </Text>
          </View>
        )}

        {/* ─── Legal Disclaimer ────────────────────────────────────────────── */}
        <View style={styles.disclaimerCard}>
          <Ionicons name="warning" size={22} color="#FF3B30" />
          <View style={{ flex: 1 }}>
            <Text style={styles.disclaimerTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >NOT A MONITORED EMERGENCY SERVICE</Text>
            <Text style={styles.disclaimerBody}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              TapTalk cannot dispatch emergency services. This app is a communication tool only.{"\n"}
              In a life-threatening emergency, always call 000 directly.{"\n\n"}
              NDIS Safeguarding: 1800 035 544 (NDIS Quality & Safeguards Commission)
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.emergencyLight },
    header: { alignItems: 'center', padding: Spacing.xl, backgroundColor: colors.emergency },
    headerEmoji: { fontSize: 48 },
    title: { fontSize: FontSize.display, fontWeight: '900', color: colors.white, marginTop: Spacing.xs },
    helpBig: {
      fontSize: 52,
      fontWeight: '900',
      letterSpacing: 4,
      marginTop: 8,
      marginBottom: 4,
    },
    subtitle: { fontSize: FontSize.md, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
    tripleZero: {
      backgroundColor: colors.emergency,
      margin: Spacing.md,
      borderRadius: Radius.xl,
      padding: Spacing.xl,
      alignItems: 'center',
      ...urgentShadow,
      minHeight: 120,
      justifyContent: 'center',
    },
    tripleZeroIcon: { fontSize: 48 },
    tripleZeroText: { fontSize: FontSize.display, fontWeight: '900', color: colors.white },
    tripleZeroSubtext: { fontSize: FontSize.md, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
    sectionTitle: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
    phraseCard: {
      flex: 1,
      margin: Spacing.xs,
      backgroundColor: colors.white,
      borderRadius: Radius.lg,
      padding: Spacing.md,
      borderWidth: 3,
      alignItems: 'center',
      minHeight: 120,
      justifyContent: 'center',
      gap: 8,
    },
    phraseIcon: { fontSize: 36, marginBottom: 4 },
    phraseText: { fontSize: FontSize.md, fontWeight: '800', textAlign: 'center', lineHeight: 20 },
    noContacts: { margin: Spacing.md, backgroundColor: colors.white, borderRadius: Radius.md, padding: Spacing.md },
    noContactsText: { color: colors.textMuted, fontSize: FontSize.md, lineHeight: 22 },
    contactCard: {
      backgroundColor: colors.white,
      marginHorizontal: Spacing.md,
      marginBottom: Spacing.sm,
      borderRadius: Radius.lg,
      padding: Spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      minHeight: MIN_TOUCH_TARGET + 16,
      ...cardShadow,
    },
    contactAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
    contactInitial: { color: colors.white, fontSize: FontSize.xl, fontWeight: '800' },
    contactInfo: { flex: 1 },
    contactName: { fontSize: FontSize.md, fontWeight: '700', color: colors.text },
    contactRelation: { fontSize: FontSize.sm, color: colors.textMuted },
    contactPhone: { fontSize: FontSize.sm, color: colors.secondary, fontWeight: '600' },
    callBadge: { backgroundColor: colors.primary, borderRadius: Radius.md, paddingHorizontal: Spacing.sm, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
    callBadgeText: { color: colors.white, fontWeight: '700' },
    crisisCard: {
      backgroundColor: colors.white,
      marginHorizontal: Spacing.md,
      marginBottom: Spacing.sm,
      borderRadius: Radius.md,
      padding: Spacing.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: MIN_TOUCH_TARGET,
    },
    crisisLabel: { fontSize: FontSize.md, fontWeight: '600', color: colors.text },
    crisisNumber: { fontSize: FontSize.md, color: colors.secondary, fontWeight: '700' },
    medicalCard: { backgroundColor: colors.white, margin: Spacing.md, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.xl },
    medicalText: { fontSize: FontSize.md, color: colors.text, fontWeight: '600', marginVertical: 2 },
    medicalNote: { fontSize: FontSize.sm, color: colors.textMuted, marginTop: Spacing.sm },
    disclaimerCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.sm,
      margin: Spacing.md,
      marginBottom: Spacing.xl,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      borderWidth: 2,
      borderColor: colors.danger,
      backgroundColor: 'rgba(255,59,48,0.08)',
    },
    disclaimerTitle: { fontSize: FontSize.md, fontWeight: '900', color: colors.danger, marginBottom: Spacing.xs },
    disclaimerBody: { fontSize: FontSize.sm, color: colors.danger, lineHeight: 20 },
  }), [colors]);
}
