import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Linking, Share, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { showActionSheet } from '@/lib/actionSheet';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import { useAppHaptics } from '@/hooks/useAppHaptics';
import { useAppStore } from '@/store/appStore';

type Recipient = 'provider' | 'commission' | 'advocacy';

const RECIPIENTS: Array<{ key: Recipient; title: string; desc: string; icon: keyof typeof Ionicons.glyphMap; contact: string; url?: string }> = [
  {
    key: 'provider',
    title: 'The provider',
    desc: 'Most complaints are resolved fastest by raising them directly with the service provider.',
    icon: 'business-outline',
    contact: 'Send to provider',
  },
  {
    key: 'commission',
    title: 'NDIS Quality and Safeguards Commission',
    desc: 'Independent agency for complaints about NDIS providers and workers. 1800 035 544.',
    icon: 'shield-checkmark-outline',
    contact: 'Lodge with NDIS Commission',
    url: 'https://www.ndiscommission.gov.au/about/complaints',
  },
  {
    key: 'advocacy',
    title: 'Disability advocacy (SA)',
    desc: 'Free independent advocacy via JFA Purple Orange or Disability Rights Advocacy Service.',
    icon: 'people-outline',
    contact: 'Contact advocacy',
    url: 'https://purpleorange.org.au/',
  },
];

export default function ComplaintsScreen() {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const profile = useAppStore((s) => s.profile);

  const [recipient, setRecipient] = useState<Recipient>('provider');
  const [providerName, setProviderName] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [whatHappened, setWhatHappened] = useState('');
  const [outcome, setOutcome] = useState('');

  const styles = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    banner: { backgroundColor: colors.primaryLight, margin: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, flexDirection: 'row', gap: Spacing.sm },
    bannerText: { flex: 1, color: colors.text, fontSize: FontSize.sm, lineHeight: 18 },
    section: { fontSize: FontSize.sm, fontWeight: '700', color: colors.text, marginBottom: 4, paddingHorizontal: Spacing.md, marginTop: Spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
    card: { backgroundColor: colors.surface, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start', minHeight: MIN_TOUCH_TARGET },
    cardSelected: { borderColor: colors.primary, borderWidth: 2 },
    cardTitle: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginBottom: 2 },
    cardDesc: { fontSize: FontSize.sm, color: colors.textSecondary, lineHeight: 18 },
    input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, padding: Spacing.md, color: colors.text, fontSize: FontSize.md, marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
    textarea: { minHeight: 96, textAlignVertical: 'top' },
    submit: { backgroundColor: colors.primary, marginHorizontal: Spacing.md, marginTop: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, alignItems: 'center', minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
    submitText: { color: '#fff', fontSize: FontSize.md, fontWeight: '700' },
    link: { color: colors.primary, textDecorationLine: 'underline', fontWeight: '600' },
    disclaimer: { fontSize: FontSize.xs, color: colors.textMuted, padding: Spacing.md, lineHeight: 16, fontStyle: 'italic' },
  }), [colors]);

  const buildBody = () => {
    const lines = [
      'NDIS Participant Complaint',
      '',
      `Recipient: ${RECIPIENTS.find((r) => r.key === recipient)?.title ?? recipient}`,
      `Date: ${new Date().toLocaleDateString('en-AU')}`,
      '',
      'Participant',
      `Name: ${profile?.full_name ?? '-'}`,
      `NDIS Number: ${profile?.ndis_number ?? '-'}`,
      '',
      `Provider / worker involved: ${providerName || '-'}`,
      `Date of incident: ${incidentDate || '-'}`,
      '',
      'What happened',
      whatHappened || '-',
      '',
      'Desired outcome',
      outcome || '-',
    ];
    return lines.join('\n');
  };

  const onSubmit = async () => {
    if (!whatHappened.trim()) {
      toast.error('Required', { description: 'Please describe what happened before submitting.' });
      return;
    }
    h.success();
    const body = buildBody();
    const subject = encodeURIComponent('NDIS Participant Complaint');
    const target = RECIPIENTS.find((r) => r.key === recipient);

    if (recipient === 'commission') {
      showActionSheet({
        title: 'Lodge with NDIS Commission',
        message: 'The NDIS Commission accepts complaints online or by phone (1800 035 544). Open the official form now?',
        options: [
          { label: 'Open form', onPress: () => Linking.openURL('https://www.ndiscommission.gov.au/about/complaints/complaints-form') },
          { label: 'Share details', onPress: () => Share.share({ message: body }) },
          { label: 'Cancel', style: 'cancel' },
        ],
      });
      return;
    }

    if (recipient === 'advocacy' && target?.url) {
      showActionSheet({
        title: 'Contact advocacy',
        message: 'Share your complaint details with an independent advocate?',
        options: [
          { label: 'Open advocacy', onPress: () => Linking.openURL(target.url!) },
          { label: 'Share details', onPress: () => Share.share({ message: body }) },
          { label: 'Cancel', style: 'cancel' },
        ],
      });
      return;
    }

    // provider
    try {
      await Share.share({ message: body, title: subject });
    } catch {}
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <NavBar title="Make a complaint" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 120 }}>
          <View style={styles.banner}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <Text style={styles.bannerText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              You have the right to complain about any NDIS service without it
              affecting your supports. Complaints can be anonymous.{'\n'}
              <Text style={styles.link} onPress={() => Linking.openURL('tel:1800035544')}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                Call the NDIS Commission: 1800 035 544
              </Text>
            </Text>
          </View>

          <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Who should receive this?</Text>
          {RECIPIENTS.map((r) => {
            const isSelected = recipient === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => { h.select(); setRecipient(r.key); }}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={r.title}
              >
                <Ionicons name={r.icon} size={22} color={isSelected ? colors.primary : colors.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{r.title}</Text>
                  <Text style={styles.cardDesc}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{r.desc}</Text>
                </View>
                {isSelected && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
              </TouchableOpacity>
            );
          })}

          <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Provider or worker name</Text>
          <TextInput
            style={styles.input}
            value={providerName}
            onChangeText={setProviderName}
            placeholder="e.g. Acme Support Services / Jane Smith"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Provider or worker name"
          />

          <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Date of incident</Text>
          <TextInput
            style={styles.input}
            value={incidentDate}
            onChangeText={setIncidentDate}
            placeholder="DD/MM/YYYY"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Date of incident"
          />

          <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >What happened?</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={whatHappened}
            onChangeText={setWhatHappened}
            placeholder="Describe what happened, when, where, and who was involved."
            placeholderTextColor={colors.textMuted}
            multiline
            accessibilityLabel="What happened"
          />

          <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >What outcome do you want?</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={outcome}
            onChangeText={setOutcome}
            placeholder="e.g. apology, different worker, refund, change to service."
            placeholderTextColor={colors.textMuted}
            multiline
            accessibilityLabel="Desired outcome"
          />

          <TouchableOpacity
            style={styles.submit}
            onPress={onSubmit}
            accessibilityRole="button"
            accessibilityLabel="Submit complaint"
          >
            <Text style={styles.submitText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Submit complaint</Text>
          </TouchableOpacity>

          <Text style={styles.disclaimer}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Submitting from this app shares your complaint via the iOS share
            sheet or opens the official form. Nothing is sent automatically
            without your action. Keep a copy for your records.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
