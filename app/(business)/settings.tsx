/**
 * TapTalk — Business Settings
 */
import React from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

export default function BusinessSettings() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const clearStore = useAppStore((s) => s.clearStore);
  const businessName = (profile as any)?.business_name ?? 'Your Business';

  async function signOut() {
    Alert.alert('Sign Out', 'Sign out from TapTalk?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          clearStore();
          await supabase.auth.signOut();
          router.replace('/(auth)/welcome');
        },
      },
    ]);
  }

  const items = [
    { label: 'Business Profile', icon: 'business-outline', route: '/(business)/profiles' },
    { label: 'Documentation Center', icon: 'document-text-outline', route: '/(business)/documentations' },
    { label: 'Compliance', icon: 'shield-checkmark-outline', route: '/(business)/compliance' },
    { label: 'Therapist Submissions', icon: 'medkit-outline', route: '/(business)/therapist-submissions' },
    { label: 'Privacy Policy', icon: 'lock-closed-outline', route: '/(aac)/privacy-policy' },
    { label: 'Terms', icon: 'document-outline', route: '/(aac)/terms' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: Spacing.lg, paddingBottom: Spacing.xl }}>
          <Text style={{ fontSize: FontSize.xxl, fontFamily: Fonts.bold, color: colors.text, letterSpacing: -0.5 }}>
            Business Settings
          </Text>
          <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 4 }}>
            {businessName}
          </Text>
        </View>

        {items.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md, marginBottom: Spacing.xs }, Shadow.sm]}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.85}
          >
            <Ionicons name={item.icon as any} size={21} color={colors.primary} style={{ marginRight: Spacing.md }} />
            <Text style={{ flex: 1, fontSize: FontSize.md, fontFamily: Fonts.medium, color: colors.text }}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF3B3020', borderRadius: Radius.md, borderWidth: 1, borderColor: '#FF3B3040', padding: Spacing.md, marginTop: Spacing.lg }, Shadow.sm]}
          onPress={signOut}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={20} color="#FF3B30" style={{ marginRight: Spacing.sm }} />
          <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.semibold, color: '#FF3B30' }}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
