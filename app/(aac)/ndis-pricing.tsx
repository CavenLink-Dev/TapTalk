import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Linking, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, FontSize, Radius, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import { searchNdisItems, NdisPriceItem } from '@/lib/ndisPricing';

const NDIS_PRICE_GUIDE_URL = 'https://www.ndis.gov.au/providers/pricing-arrangements';

export default function NdisPricingScreen() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<NdisPriceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<NdisPriceItem | null>(null);
  const [hours, setHours] = useState('1');

  const styles = useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    banner: { backgroundColor: colors.primaryLight, margin: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, flexDirection: 'row', gap: Spacing.sm },
    bannerText: { flex: 1, color: colors.text, fontSize: FontSize.sm, lineHeight: 18 },
    link: { color: colors.primary, textDecorationLine: 'underline', fontWeight: '600' },
    input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md, padding: Spacing.md, color: colors.text, fontSize: FontSize.md, marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
    label: { fontSize: FontSize.sm, fontWeight: '700', color: colors.text, marginBottom: 4, paddingHorizontal: Spacing.md },
    card: { backgroundColor: colors.surface, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border },
    cardSelected: { borderColor: colors.primary, borderWidth: 2 },
    cardTitle: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginBottom: 4 },
    cardMeta: { fontSize: FontSize.sm, color: colors.textSecondary, marginBottom: 2 },
    rate: { fontSize: FontSize.lg, fontWeight: '800', color: colors.primary, marginTop: 4 },
    calc: { backgroundColor: colors.surface, margin: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: colors.border },
    calcTitle: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginBottom: Spacing.sm },
    calcRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 4 },
    calcLabel: { fontSize: FontSize.sm, color: colors.textSecondary, flex: 1 },
    calcValue: { fontSize: FontSize.md, fontWeight: '700', color: colors.text },
    total: { fontSize: FontSize.xl, fontWeight: '800', color: colors.primary, textAlign: 'right', marginTop: Spacing.sm },
    empty: { color: colors.textMuted, textAlign: 'center', padding: Spacing.lg },
    hoursInput: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: Radius.sm, padding: 8, width: 80, textAlign: 'center', color: colors.text, fontSize: FontSize.md },
    disclaimer: { fontSize: FontSize.xs, color: colors.textMuted, padding: Spacing.md, lineHeight: 16, fontStyle: 'italic' },
  }), [colors]);

  const runSearch = async (q: string) => {
    setLoading(true);
    try {
      const results = await searchNdisItems(q, { limit: 30 });
      setItems(results);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handle = setTimeout(() => {
      if (query.trim().length >= 2) runSearch(query.trim());
      else setItems([]);
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  const total = selected ? (parseFloat(hours) || 0) * selected.weekday_rate : 0;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <NavBar title="NDIS Pricing" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 120 }}>
          <View style={styles.banner}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <Text style={styles.bannerText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              Rates are based on the current NDIS Price Guide. Always verify against
              the official guide before purchasing supports.{'\n'}
              <Text style={styles.link} onPress={() => Linking.openURL(NDIS_PRICE_GUIDE_URL)}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                Open official NDIS Price Guide →
              </Text>
            </Text>
          </View>

          <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Search support item</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. self-care, support coordination"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="Search NDIS support item"
            autoCorrect={false}
          />

          {loading && (
        <View style={{ padding: 24, gap: 12 }}>
          {[0,1,2,3].map(i => <CardRowSkeleton key={i} />)}
        </View>
      )}

          {!loading && query.trim().length >= 2 && items.length === 0 && (
            <Text style={styles.empty}
            maxFontSizeMultiplier={MaxFontScale.body}
          >No items match “{query}”.</Text>
          )}

          {items.map((it) => {
            const isSelected = selected?.item_number === it.item_number;
            return (
              <TouchableOpacity
                key={it.item_number}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => setSelected(it)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${it.description}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={styles.cardTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{it.description}</Text>
                <Text style={styles.cardMeta}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{it.support_category} · {it.item_number}</Text>
                <Text style={styles.rate}
            maxFontSizeMultiplier={MaxFontScale.body}
          >${it.weekday_rate.toFixed(2)} / {it.unit.toLowerCase()}</Text>
              </TouchableOpacity>
            );
          })}

          {selected && (
            <View style={styles.calc}>
              <Text style={styles.calcTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cost calculator</Text>
              <Text style={styles.cardMeta} numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{selected.description}</Text>
              <View style={[styles.calcRow, { marginTop: Spacing.md }]}>
                <Text style={styles.calcLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Rate per {selected.unit.toLowerCase()}</Text>
                <Text style={styles.calcValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >${selected.weekday_rate.toFixed(2)}</Text>
              </View>
              <View style={styles.calcRow}>
                <Text style={styles.calcLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{selected.unit}s</Text>
                <TextInput
                  style={styles.hoursInput}
                  value={hours}
                  onChangeText={setHours}
                  keyboardType="decimal-pad"
                  accessibilityLabel={`Number of ${selected.unit.toLowerCase()}s`}
                />
              </View>
              <Text style={styles.total}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Total: ${total.toFixed(2)}</Text>
            </View>
          )}

          <Text style={styles.disclaimer}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Disclaimer: Estimates are indicative only. Saturday, Sunday, evening
            and public holiday rates differ. The NDIA updates the Price Guide
            annually (typically 1 July). Confirm rates and item numbers with your
            plan manager or the official NDIS Price Guide PDF before purchase.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
