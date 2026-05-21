import AuthBackground from '@/components/AuthBackground';
import {
    Fonts,
    FontSize,
    MIN_TOUCH_TARGET,
    Radius,
    Shadow,
    Spacing, MaxFontScale } from '@/constants/theme';
import type { ThemeKey } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const THEMES: { key: ThemeKey; label: string; icon: string; desc: string; previewA: string; previewB: string; dark?: boolean }[] = [
  // Curated dark-first palette. Defaults to Midnight Blue.
  { key: 'dark',        label: 'Midnight Blue',   icon: 'moon-outline',           desc: 'Default. Deep AMOLED with bright iOS blue.',         previewA: '#000000', previewB: '#0A84FF', dark: true },
  { key: 'sunsetDark',  label: 'Ember',           icon: 'bonfire-outline',        desc: 'Night sky with warm coral buttons.',                 previewA: '#1A0A00', previewB: '#FF7043', dark: true },
  { key: 'oceanDark',   label: 'Deep Sea',        icon: 'fish-outline',           desc: 'Abyss navy with bright cyan buttons.',               previewA: '#00091A', previewB: '#00B4D8', dark: true },
  { key: 'midnight',    label: 'Royal Violet',    icon: 'planet-outline',         desc: 'Deep purple on black with lavender buttons.',        previewA: '#0A0010', previewB: '#A855F7', dark: true },
  { key: 'auroraDark',  label: 'Aurora',          icon: 'telescope-outline',      desc: 'Midnight aurora with glowing teal on black.',        previewA: '#000D0C', previewB: '#00E5CC', dark: true },
  { key: 'light',       label: 'Daylight',        icon: 'sunny-outline',          desc: 'Bright. Best for sunlit environments.',              previewA: '#F0F7FF', previewB: '#007AFF' },
  { key: 'system',      label: 'Follow System',   icon: 'phone-portrait-outline', desc: 'Switches with your device.',                         previewA: '#F2F2F7', previewB: '#8E8E93' },
];

export default function AppearancePickerScreen() {
  const styles = useStyles();

  const { colors }   = useTheme();
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setThemeMode  = useAppStore((s) => s.setThemeMode);
  const profile       = useAppStore((s) => s.profile);
  const reduceMotion  = useReduceMotion();

  const [picked, setPicked] = useState<ThemeKey>(
    (profile?.theme as ThemeKey) ?? 'dark',
  );
  const [saving, setSaving] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslY = useRef(new Animated.Value(20)).current;
  const btnScale      = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) { headerOpacity.setValue(1); headerTranslY.setValue(0); return; }
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
      Animated.spring(headerTranslY, { toValue: 0, useNativeDriver: true, damping: 16, stiffness: 160 }),
    ]).start();
  }, [reduceMotion]);

  const onPick = (key: ThemeKey) => {
    Haptics.selectionAsync();
    setPicked(key);
    setThemeMode(key);
  };

  const onBtnIn  = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!reduceMotion) Animated.spring(btnScale, { toValue: 0.95, useNativeDriver: true, damping: 12, stiffness: 280 }).start();
    else btnScale.setValue(0.95);
  };
  const onBtnOut = () => {
    if (!reduceMotion) Animated.spring(btnScale, { toValue: 1, useNativeDriver: true, damping: 12, stiffness: 280 }).start();
    else btnScale.setValue(1);
  };

  const onContinue = async () => {
    setSaving(true);
    try {
      setThemeMode(picked);
      await updateProfile({ theme: picked });
      router.replace('/(auth)/subscribe');
    } catch (err) {
      toast.error('Could not save', { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.header, { opacity: headerOpacity, transform: [{ translateY: headerTranslY }] }]}>
          <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >One last thing</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Choose your look
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Pick a style that feels right. You can change it any time in Settings.
          </Text>
        </Animated.View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.grid}>
            {THEMES.map((t) => (
              <ThemeChip
                key={t.key}
                def={t}
                active={picked === t.key}
                onPress={() => onPick(t.key)}
                colors={colors}
                reduceMotion={reduceMotion}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.ctaWrap}>
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[styles.cta, saving && styles.ctaDisabled]}
              onPressIn={onBtnIn} onPressOut={onBtnOut}
              onPress={onContinue} disabled={saving}
              activeOpacity={1}
              accessibilityRole="button"
              accessibilityLabel={`Continue with ${picked} appearance`}
              accessibilityState={{ busy: saving }}
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Text style={styles.ctaText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Continue</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── ThemeChip ───────────────────────────────────────────────────────────────
function ThemeChip({ def, active, onPress, colors, reduceMotion }: {
  def: { key: ThemeKey; label: string; icon: string; desc: string; previewA: string; previewB: string; dark?: boolean };
  active: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  reduceMotion: boolean;
}) {
  const styles = useStyles();
  const scale = useRef(new Animated.Value(1)).current;

  const onIn = () => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, damping: 12, stiffness: 300 }).start();
  };
  const onOut = () => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 12, stiffness: 300 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.chip,
          { backgroundColor: colors.surface, borderColor: active ? def.previewB : colors.border, borderWidth: active ? 2.5 : 1.5 },
          active && Shadow.md,
        ]}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={1}
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
        accessibilityLabel={`${def.label}. ${def.desc}`}
      >
        {/* Swatch */}
        <View style={[styles.swatch, { backgroundColor: def.previewA }]}>
          <View style={[styles.swatchBar, { backgroundColor: def.previewB }]} />
          <View style={[styles.swatchLine, { backgroundColor: def.dark ? '#fff' : '#000', opacity: 0.5 }]} />
          <View style={[styles.swatchLineShort, { backgroundColor: def.dark ? '#fff' : '#000', opacity: 0.28 }]} />
          <View style={[styles.swatchDot, { backgroundColor: def.previewB }]} />
        </View>
        {/* Label row */}
        <View style={styles.chipBody}>
          <Ionicons name={def.icon as any} size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.chipLabel, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{def.label}</Text>
            <Text style={[styles.chipDesc, { color: colors.textSecondary }]} numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{def.desc}</Text>
          </View>
          {active && <Ionicons name="checkmark-circle" size={22} color={def.previewB} />}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  safe:    { flex: 1 },
  header:  { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, gap: Spacing.sm },
  badge:   { alignSelf: 'flex-start', paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full },
  badgeText: { fontSize: FontSize.sm, fontFamily: Fonts.semibold },
  title:   { fontSize: FontSize.xxl, fontFamily: Fonts.black, lineHeight: 38 },
  subtitle:{ fontSize: FontSize.md, fontFamily: Fonts.regular, lineHeight: 22 },

  scrollContent: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: 20, gap: 10 },
  grid: { gap: 10 },

  chip: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  swatch: {
    height: 64,
    padding: 10,
    gap: 5,
  },
  swatchBar: {
    height: 14,
    borderRadius: 5,
    width: '35%',
  },
  swatchLine: {
    height: 5,
    borderRadius: 3,
    width: '65%',
  },
  swatchLineShort: {
    height: 5,
    borderRadius: 3,
    width: '40%',
  },
  swatchDot: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  chipBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: 10,
  },
  chipEmoji: { fontSize: 22, lineHeight: 26 },
  chipLabel: { fontSize: FontSize.md, fontFamily: Fonts.semibold, marginBottom: 1 },
  chipDesc:  { fontSize: FontSize.xs, fontFamily: Fonts.regular },

  ctaWrap: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.lg, paddingTop: Spacing.sm },
  cta: {
    backgroundColor: colors.primary, borderRadius: Radius.full,
    minHeight: MIN_TOUCH_TARGET + 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    ...Shadow.lg,
  },
  ctaDisabled: { opacity: 0.65 },
  ctaText:     { color: '#fff', fontFamily: Fonts.bold, fontSize: FontSize.lg },
}), [colors]);
}
