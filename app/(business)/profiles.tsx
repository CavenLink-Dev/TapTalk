/**
 * TapTalk — Business Profile Summary
 */
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/lib/theme';
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <View style={{ marginBottom: Spacing.sm }}>
      <Text style={{ fontSize: 11, fontFamily: Fonts.semibold, color: '#8E8E93', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>
        {label}
      </Text>
      <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular }}>
        {value || '-'}
      </Text>
    </View>
  );
}

export default function BusinessProfiles() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: Spacing.lg, paddingBottom: Spacing.md }}>
          <Text style={{ fontSize: FontSize.xxl, fontFamily: Fonts.bold, color: colors.text, letterSpacing: -0.5 }}>
            Business Profile
          </Text>
          <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 2 }}>
            Core org details used across worker and client workflows.
          </Text>
        </View>

        <View style={[{ backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md }, Shadow.sm]}>
          <Field label="Business Name" value={(profile as any)?.business_name} />
          <Field label="Business ID" value={(profile as any)?.business_id} />
          <Field label="Owner Name" value={profile?.full_name} />
          <Field label="Owner Email" value={(profile as any)?.email} />
          <Field label="Phone" value={(profile as any)?.phone} />
          <Field label="Role" value={profile?.role || (profile as any)?.user_role} />
          <Field label="Address" value={(profile as any)?.address} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
