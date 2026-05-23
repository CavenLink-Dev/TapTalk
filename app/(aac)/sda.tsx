import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';

const CATEGORIES = [
  {
    key: 'improved',
    title: 'Improved Liveability',
    icon: 'home-outline' as const,
    desc: 'Homes with better physical access for people with sensory, intellectual or cognitive impairment.',
  },
  {
    key: 'fully',
    title: 'Fully Accessible',
    icon: 'accessibility-outline' as const,
    desc: 'Built for people with significant physical impairment. Wheelchair-friendly throughout.',
  },
  {
    key: 'robust',
    title: 'Robust',
    icon: 'shield-checkmark-outline' as const,
    desc: 'Resilient construction reducing risk to residents and others. Suits complex behaviours of concern.',
  },
  {
    key: 'high',
    title: 'High Physical Support',
    icon: 'medkit-outline' as const,
    desc: 'For people with very high support needs. Ceiling hoists, structural provision for assistive tech.',
  },
];

const LINKS = [
  {
    title: 'Housing Hub - find SDA vacancies',
    desc: 'Australia’s biggest directory of accessible homes and SDA listings.',
    url: 'https://www.housinghub.org.au/',
    icon: 'search-outline' as const,
  },
  {
    title: 'NDIS - Specialist Disability Accommodation',
    desc: 'Eligibility, design categories, funding and rules.',
    url: 'https://www.ndis.gov.au/participants/home-and-living/specialist-disability-accommodation',
    icon: 'document-text-outline' as const,
  },
  {
    title: 'SA Housing Authority',
    desc: 'South Australian public and disability-supported housing.',
    url: 'https://www.sa.gov.au/topics/housing',
    icon: 'business-outline' as const,
  },
];

export default function SDAScreen() {
  const { colors } = useTheme();

  const styles = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    banner: { backgroundColor: colors.primaryLight, margin: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, flexDirection: 'row', gap: Spacing.sm },
    bannerText: { flex: 1, color: colors.primaryDark, fontSize: FontSize.sm, lineHeight: 18 },
    sectionTitle: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text, paddingHorizontal: Spacing.md, marginTop: Spacing.md, marginBottom: Spacing.sm },
    card: { backgroundColor: colors.surface, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
    iconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
    cardBody: { flex: 1 },
    cardTitle: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginBottom: 2 },
    cardDesc: { fontSize: FontSize.sm, color: colors.textSecondary, lineHeight: 18 },
    linkBtn: { backgroundColor: colors.surface, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: Spacing.md, alignItems: 'center', minHeight: MIN_TOUCH_TARGET },
    disclaimer: { fontSize: FontSize.xs, color: colors.textMuted, padding: Spacing.md, lineHeight: 16, fontStyle: 'italic' },
  }), [colors]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <NavBar title="SDA Housing" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.banner}>
          <Ionicons name="home" size={20} color={colors.primaryDark} />
          <Text style={styles.bannerText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Specialist Disability Accommodation (SDA) is purpose-built or modified
            housing for people with extreme functional impairment or very high
            support needs. Funded separately from SIL through your NDIS plan.
          </Text>
        </View>

        <Text style={styles.sectionTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >SDA design categories</Text>
        {CATEGORIES.map((c) => (
          <View key={c.key} style={styles.card}>
            <View style={styles.iconWrap}>
              <Ionicons name={c.icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{c.title}</Text>
              <Text style={styles.cardDesc}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{c.desc}</Text>
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Find housing</Text>
        {LINKS.map((l) => (
          <TouchableOpacity
            key={l.url}
            style={styles.linkBtn}
            onPress={() => Linking.openURL(l.url)}
            accessibilityRole="link"
            accessibilityLabel={l.title}
            accessibilityHint="Opens in browser"
          >
            <Ionicons name={l.icon} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{l.title}</Text>
              <Text style={styles.cardDesc}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{l.desc}</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}

        <Text style={styles.disclaimer}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          SDA eligibility is decided by the NDIA based on functional and housing
          assessments. Most participants do not qualify for SDA. If you think SDA
          may be right, speak with your Support Coordinator or Local Area
          Coordinator before applying.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
