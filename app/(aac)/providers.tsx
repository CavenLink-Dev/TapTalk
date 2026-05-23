import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Linking, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/appStore';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { NDIS_SUPPORT_CATEGORIES } from '@/constants/data';
import { Ionicons } from '@expo/vector-icons';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import IOSSearchBar from '@/components/IOSSearchBar';
import EmptyState from '@/components/EmptyState';

// Static provider seed - replace with live API/DB in production.
// `registered` indicates NDIS Commission registration (verifiable at
// ndis.gov.au/participants/find-registered-provider).
const PROVIDER_SEED = [
  { id: '1', name: 'Minda', category: 'Daily Activities', suburb: 'Woodville', phone: '08 8406 0000', website: 'https://minda.com.au', rating: 4.7, registered: true },
  { id: '2', name: 'Novita', category: 'Daily Activities', suburb: 'Regency Park', phone: '1300 668 482', website: 'https://novita.org.au', rating: 4.8, registered: true },
  { id: '3', name: 'Disability SA', category: 'Support Coordination', suburb: 'Adelaide CBD', phone: '1300 786 117', website: 'https://dhs.sa.gov.au', rating: 4.4, registered: true },
  { id: '4', name: 'Inclusion SA', category: 'Community Participation', suburb: 'Fullarton', phone: '08 8379 3644', website: 'https://inclusionsa.org.au', rating: 4.6, registered: true },
  { id: '5', name: 'CADA', category: 'Assistive Technology', suburb: 'Regency Park', phone: '08 8245 7700', website: 'https://cada.com.au', rating: 4.5, registered: true },
  { id: '6', name: 'OARS Community Transitions', category: 'Daily Activities', suburb: 'Mile End', phone: '08 8351 9500', website: 'https://oars.org.au', rating: 4.3, registered: true },
  { id: '7', name: 'Autism SA', category: 'Behaviour Support', suburb: 'Hilton', phone: '08 8379 6976', website: 'https://autismsa.org.au', rating: 4.9, registered: true },
  { id: '8', name: 'Interchange SA', category: 'Community Participation', suburb: 'Magill', phone: '08 8379 5398', website: 'https://interchangesa.org.au', rating: 4.7, registered: true },
  { id: '9', name: 'Julia Farr Services', category: 'Home Modifications', suburb: 'Fullarton', phone: '08 8372 4444', website: 'https://juliafarr.org.au', rating: 4.6, registered: true },
  { id: '10', name: 'Anglicare SA', category: 'Support Coordination', suburb: 'Adelaide CBD', phone: '1800 264 524', website: 'https://anglicaresa.com.au', rating: 4.5, registered: true },
  { id: '11', name: 'Cara', category: 'Supported Independent Living', suburb: 'Hindmarsh', phone: '08 8243 7000', website: 'https://cara.org.au', rating: 4.7, registered: true },
  { id: '12', name: 'Lighthouse Disability', category: 'Supported Independent Living', suburb: 'Marleston', phone: '08 8159 0900', website: 'https://lighthousedisability.org.au', rating: 4.6, registered: true },
  { id: '13', name: 'Bedford Group', category: 'Daily Activities', suburb: 'Panorama', phone: '08 8275 0211', website: 'https://bedfordgroup.com.au', rating: 4.5, registered: true },
  { id: '14', name: 'Can:Do Group', category: 'Therapeutic Supports', suburb: 'Welland', phone: '08 8159 8100', website: 'https://cando.org.au', rating: 4.8, registered: true },
  { id: '15', name: 'Options Coordination', category: 'Support Coordination', suburb: 'Adelaide CBD', phone: '08 7081 7600', website: 'https://optionscoordination.com.au', rating: 4.6, registered: true },
  { id: '16', name: 'Todos Disability Services', category: 'Daily Activities', suburb: 'Salisbury', phone: '08 8281 2814', website: 'https://todos.org.au', rating: 4.5, registered: true },
  { id: '17', name: 'Mind Australia', category: 'Psychosocial Recovery Coach', suburb: 'Adelaide CBD', phone: '1300 286 463', website: 'https://mindaustralia.org.au', rating: 4.4, registered: true },
  { id: '18', name: 'My Plan Manager', category: 'Plan Management', suburb: 'Adelaide CBD', phone: '1800 861 272', website: 'https://myplanmanager.com.au', rating: 4.7, registered: true },
  { id: '19', name: 'Plan Partners', category: 'Plan Management', suburb: 'Adelaide CBD', phone: '1300 333 700', website: 'https://planpartners.com.au', rating: 4.6, registered: true },
  { id: '20', name: 'SCOSA', category: 'Specialist Disability Accommodation (SDA)', suburb: 'Klemzig', phone: '08 8261 9555', website: 'https://scosa.org.au', rating: 4.5, registered: true },
];

export default function ProvidersScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const speak = useAppStore((s) => s.speak);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    header: { backgroundColor: colors.surface, borderBottomColor: colors.border },
    title: { color: colors.text },
    subtitle: { color: colors.textMuted },
    searchInput: { borderColor: colors.border, color: colors.text },
    categoryScroll: { backgroundColor: colors.surface, borderBottomColor: colors.border },
    categoryChip: { borderColor: colors.border },
    categoryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    categoryChipText: { color: colors.textSecondary },
    categoryChipTextActive: { color: colors.white },
    emptyTitle: { color: colors.textSecondary },
    emptySubtitle: { color: colors.textMuted },
    providerCard: { backgroundColor: colors.surface, borderColor: colors.border },
    providerAvatar: { backgroundColor: colors.primary },
    providerInitial: { color: colors.white },
    providerName: { color: colors.text },
    providerCategory: { color: colors.primary },
    providerSuburb: { color: colors.textMuted },
    ratingBadge: { backgroundColor: colors.primaryLight },
    ratingText: { color: colors.primaryDark },
    callBtn: { backgroundColor: colors.primary },
    callBtnText: { color: colors.white },
    webBtn: { backgroundColor: colors.surface, borderColor: colors.border },
    webBtnText: { color: colors.textSecondary },
    speakBtn: { backgroundColor: colors.secondaryLight },
    disclaimer: { color: colors.textMuted },
  }), [colors]);

  const filtered = PROVIDER_SEED.filter((p) => {
    const matchSearch = !search.trim() || p.name.toLowerCase().includes(search.toLowerCase()) || p.suburb.toLowerCase().includes(search.toLowerCase());
    const matchCat = !selectedCategory || p.category === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <SafeAreaView style={[styles.container, themed.container]} edges={['bottom', 'left', 'right']}>
      <NavBar title="NDIS Providers" />
      {/* Header */}
      <View style={[styles.header, themed.header]}>
        <Text style={[styles.title, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >NDIS Providers</Text>
        <Text style={[styles.subtitle, themed.subtitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Adelaide SA</Text>
        <IOSSearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search providers"
          accessibilityLabel="Search NDIS providers"
          style={{ marginTop: 8 }}
        />
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.categoryScroll, themed.categoryScroll]}>
        <View style={styles.categoryRow}>
          <TouchableOpacity
            style={[styles.categoryChip, themed.categoryChip, !selectedCategory && styles.categoryChipActive, !selectedCategory && themed.categoryChipActive]}
            onPress={() => setSelectedCategory(null)}
            accessibilityRole="radio"
            accessibilityLabel="All categories"
            accessibilityState={{ checked: !selectedCategory }}
          >
            <Text style={[styles.categoryChipText, themed.categoryChipText, !selectedCategory && styles.categoryChipTextActive, !selectedCategory && themed.categoryChipTextActive]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >All</Text>
          </TouchableOpacity>
          {NDIS_SUPPORT_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              style={[styles.categoryChip, themed.categoryChip, selectedCategory === cat.label && styles.categoryChipActive, selectedCategory === cat.label && themed.categoryChipActive]}
              onPress={() => setSelectedCategory(cat.label)}
              accessibilityRole="radio"
              accessibilityLabel={cat.label}
              accessibilityState={{ checked: selectedCategory === cat.label }}
            >
              <Text style={[styles.categoryChipText, themed.categoryChipText, selectedCategory === cat.label && styles.categoryChipTextActive, selectedCategory === cat.label && themed.categoryChipTextActive]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Provider list */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {filtered.length === 0 ? (
          <EmptyState
            icon="business-outline"
            title="No providers found"
            subtitle="Try a different search term or pick another category."
          />
        ) : (
          filtered.map((provider) => (
            <View key={provider.id} style={[styles.providerCard, themed.providerCard]}>
              <View style={styles.providerCardTop}>
                <View style={[styles.providerAvatar, themed.providerAvatar]}>
                  <Text style={[styles.providerInitial, themed.providerInitial]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.name.charAt(0)}</Text>
                </View>
                <View style={styles.providerInfo}>
                  <Text style={[styles.providerName, themed.providerName]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.name}</Text>
                  <Text style={[styles.providerCategory, themed.providerCategory]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.category}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="location" size={13} color={colors.textSecondary} />
                    <Text style={[styles.providerSuburb, themed.providerSuburb]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.suburb}, SA</Text>
                  </View>
                </View>
                <View style={[styles.ratingBadge, themed.ratingBadge]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="star" size={12} color="#FFB800" />
                    <Text style={[styles.ratingText, themed.ratingText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.rating}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.providerActions}>
                <TouchableOpacity
                  style={[styles.callBtn, themed.callBtn]}
                  onPress={() => Linking.openURL(`tel:${provider.phone}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${provider.name}`}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="call" size={14} color={colors.white} />
                    <Text style={[styles.callBtnText, themed.callBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{provider.phone}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.webBtn, themed.webBtn]}
                  onPress={() => Linking.openURL(provider.website)}
                  accessibilityRole="button"
                  accessibilityLabel={`Visit ${provider.name} website`}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="globe" size={14} color={colors.primary} />
                    <Text style={[styles.webBtnText, themed.webBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Website</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.speakBtn, themed.speakBtn]}
                  onPress={() => speak(`${provider.name}, ${provider.category}, ${provider.suburb}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Speak ${provider.name} details`}
                >
                  <Ionicons name="volume-high" size={18} color={colors.secondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.speakBtn, themed.speakBtn]}
                  onPress={() => Share.share({
                    message: `${provider.name} - ${provider.category}\n${provider.suburb}, SA\nPhone: ${provider.phone}\n${provider.website}`,
                    url: provider.website,
                    title: provider.name,
                  }).catch(() => {})}
                  accessibilityRole="button"
                  accessibilityLabel={`Share ${provider.name}`}
                  accessibilityHint="Opens iOS share sheet"
                >
                  <Ionicons name="share-outline" size={18} color={colors.secondary} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <Text style={[styles.disclaimer, themed.disclaimer]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          Provider list is for reference only. Always verify registration at ndis.gov.au/participants/find-registered-provider
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, padding: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: FontSize.sm, color: colors.textMuted, marginBottom: Spacing.sm },
  searchInput: { borderWidth: 1.5, borderColor: colors.border, borderRadius: Radius.md, padding: Spacing.sm, fontSize: FontSize.md, color: colors.text, minHeight: MIN_TOUCH_TARGET },
  categoryScroll: { maxHeight: 56, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  categoryRow: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.sm },
  categoryChip: { borderRadius: Radius.full, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: Spacing.md, minHeight: 36, justifyContent: 'center' },
  categoryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryChipText: { fontSize: FontSize.xs, color: colors.textSecondary, fontWeight: '600' },
  categoryChipTextActive: { color: colors.white },
  listContent: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: 140 },
  empty: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 },
  emptySubtitle: { fontSize: FontSize.md, color: colors.textMuted },
  providerCard: { backgroundColor: colors.surface, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: colors.border },
  providerCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.sm },
  providerAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  providerInitial: { color: colors.white, fontSize: FontSize.lg, fontWeight: '800' },
  providerInfo: { flex: 1 },
  providerName: { fontSize: FontSize.md, fontWeight: '700', color: colors.text },
  providerCategory: { fontSize: FontSize.sm, color: colors.primary, fontWeight: '600', marginTop: 2 },
  providerSuburb: { fontSize: FontSize.sm, color: colors.textMuted },
  ratingBadge: { backgroundColor: colors.primaryLight, borderRadius: Radius.sm, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  ratingText: { fontSize: FontSize.sm, color: colors.primaryDark, fontWeight: '700' },
  providerActions: { flexDirection: 'row', gap: Spacing.sm },
  callBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: Radius.md, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', alignItems: 'center' },
  callBtnText: { color: colors.white, fontWeight: '700', fontSize: FontSize.xs },
  webBtn: { flex: 1, backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1.5, borderColor: colors.border, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', alignItems: 'center' },
  webBtnText: { color: colors.textSecondary, fontWeight: '700', fontSize: FontSize.xs },
  speakBtn: { width: MIN_TOUCH_TARGET, backgroundColor: colors.secondaryLight, borderRadius: Radius.md, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', alignItems: 'center' },
  disclaimer: { fontSize: FontSize.xs, color: colors.textMuted, textAlign: 'center', marginTop: Spacing.md, lineHeight: 16, paddingHorizontal: Spacing.md },
}), [colors]);
}
