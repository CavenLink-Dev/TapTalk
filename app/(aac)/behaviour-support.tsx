import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';

import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import { useAppHaptics } from '@/hooks/useAppHaptics';

const RESTRICTIVE_PRACTICES = [
  { key: 'seclusion',   label: 'Seclusion',           hint: 'Person confined alone in a room or area' },
  { key: 'chemical',    label: 'Chemical restraint',  hint: 'Medication used to influence behaviour, not for treatment' },
  { key: 'mechanical',  label: 'Mechanical restraint', hint: 'Device used to restrict free movement' },
  { key: 'physical',    label: 'Physical restraint',  hint: 'Hands-on holding to restrict movement' },
  { key: 'environmental', label: 'Environmental restraint', hint: 'Restricting access to part of an environment' },
];

const COMMISSION_URL = 'https://www.ndiscommission.gov.au/providers/registered-ndis-providers/provider-responsibilities/behaviour-support';
const REPORT_URL = 'https://www.ndiscommission.gov.au/about/incident-management-reportable-incidents';

export default function BehaviourSupportPlanScreen() {
  const { colors } = useTheme();
  const h = useAppHaptics();

  const styles = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    banner: { backgroundColor: colors.primaryLight, margin: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, flexDirection: 'row', gap: Spacing.sm },
    bannerText: { flex: 1, color: colors.text, fontSize: FontSize.sm, lineHeight: 19 },
    section: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginTop: Spacing.lg, marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
    body: { fontSize: FontSize.sm, color: colors.textSecondary, lineHeight: 20, marginHorizontal: Spacing.md },
    card: { backgroundColor: colors.surface, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border },
    rpLabel: { fontSize: FontSize.md, fontWeight: '600', color: colors.text, marginBottom: 2 },
    rpHint: { fontSize: FontSize.xs, color: colors.textSecondary },
    linkBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginHorizontal: Spacing.md, marginTop: Spacing.sm, paddingVertical: Spacing.md, paddingHorizontal: Spacing.md, backgroundColor: colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border, minHeight: MIN_TOUCH_TARGET },
    linkText: { flex: 1, color: colors.text, fontSize: FontSize.md, fontWeight: '600' },
  }), [colors]);

  const openLink = async (url: string) => {
    h.tap();
    try { await Linking.openURL(url); }
    catch { toast.error('Could not open link'); }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <NavBar title="Behaviour Support Plans" />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>

        <View style={styles.banner}>
          <Ionicons name="information-circle" size={22} color={colors.primary} />
          <Text style={styles.bannerText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            A Behaviour Support Plan (BSP) is written by a registered NDIS Behaviour Support Practitioner. It guides supports for participants whose behaviour places themselves or others at risk.
          </Text>
        </View>

        <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >What a BSP must include</Text>
        <Text style={styles.body}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          • The participant\'s strengths, communication style, and goals{'\n'}
          • Functions of the behaviours of concern{'\n'}
          • Proactive and preventative strategies{'\n'}
          • Skill-teaching plan{'\n'}
          • Any regulated restrictive practices and a plan to reduce them{'\n'}
          • Authorisation under South Australian law where required
        </Text>

        <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Regulated restrictive practices</Text>
        <Text style={[styles.body, { marginBottom: Spacing.md }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          The NDIS Quality and Safeguards Commission regulates five types of restrictive practice. If any are used, they must be reported monthly by the registered provider.
        </Text>
        {RESTRICTIVE_PRACTICES.map((rp) => (
          <View key={rp.key} style={styles.card}>
            <Text style={styles.rpLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{rp.label}</Text>
            <Text style={styles.rpHint}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{rp.hint}</Text>
          </View>
        ))}

        <Text style={styles.section}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Your rights</Text>
        <Text style={styles.body}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          You and your nominee have the right to a copy of your current BSP, to be involved in writing it, and to ask for it to be reviewed at any time. Restrictive practices must be the least restrictive option, used for the shortest time, and reduced over time.
        </Text>

        <TouchableOpacity style={styles.linkBtn} onPress={() => openLink(COMMISSION_URL)} accessibilityRole="link">
          <Ionicons name="open-outline" size={20} color={colors.primary} />
          <Text style={styles.linkText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >NDIS Commission: behaviour support</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkBtn} onPress={() => openLink(REPORT_URL)} accessibilityRole="link">
          <Ionicons name="open-outline" size={20} color={colors.primary} />
          <Text style={styles.linkText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Report a reportable incident</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}
