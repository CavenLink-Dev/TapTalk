/**
 * TapTalk — Worker More Screen
 * Settings, profile, sign out.
 */
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { Fonts, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';

export default function WorkerMore() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const clearStore = useAppStore((s) => s.clearStore);
  const firstName = profile?.full_name ?? 'Worker';
  const initials = firstName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  async function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        clearStore();
        await supabase.auth.signOut();
        router.replace('/(auth)/welcome');
      }},
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: Spacing.lg, paddingBottom: Spacing.xl, alignItems: 'center' }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm }}>
            <Text style={{ fontSize: 28, fontFamily: Fonts.bold, color: colors.primary }}>{initials}</Text>
          </View>
          <Text style={{ fontSize: FontSize.xl, fontFamily: Fonts.bold, color: colors.text }}>{firstName}</Text>
          <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 2 }}>Support Worker</Text>
        </View>

        {[
          { label: 'Notification Settings', icon: 'notifications-outline', action: () => {} },
          { label: 'Privacy Policy',        icon: 'shield-outline',        action: () => router.push('/(aac)/privacy-policy') },
          { label: 'Terms of Use',          icon: 'document-outline',      action: () => router.push('/(aac)/terms') },
          { label: 'Help & Support',        icon: 'help-circle-outline',   action: () => {} },
        ].map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md, marginBottom: Spacing.xs }, Shadow.xs]}
            onPress={item.action}
            activeOpacity={0.8}
            accessibilityLabel={item.label}
          >
            <Ionicons name={item.icon as any} size={22} color={colors.primary} style={{ marginRight: Spacing.md }} />
            <Text style={{ flex: 1, fontSize: FontSize.md, fontFamily: Fonts.medium, color: colors.text }}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF3B3020', borderRadius: Radius.md, borderWidth: 1, borderColor: '#FF3B3040', padding: Spacing.md, marginTop: Spacing.lg }, Shadow.xs]}
          onPress={handleSignOut}
          activeOpacity={0.8}
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={20} color="#FF3B30" style={{ marginRight: Spacing.sm }} />
          <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.semibold, color: '#FF3B30' }}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
