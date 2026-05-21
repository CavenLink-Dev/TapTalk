/**
 * TapTalk — Worker Docs Screen
 * Documentation center: shift notes, incident reports, progress notes.
 */
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/lib/theme';
import { Fonts, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';

const DOC_ITEMS = [
  { label: 'Incidents',     subtitle: 'Report & view incidents',     icon: 'warning-outline',        route: '/(worker)/incidents',       color: '#FF3B30' },
  { label: 'Goals',         subtitle: 'Participant NDIS goals',      icon: 'checkmark-circle-outline', route: '/(worker)/goals',           color: '#12B886' },
  { label: 'Comms Log',    subtitle: 'Communication records',        icon: 'chatbubbles-outline',     route: '/(worker)/communications',  color: '#5AC8FA' },
  { label: 'Support Plans', subtitle: 'Active NDIS support plans',   icon: 'document-text-outline',  route: '/(aac)/support-notes',      color: '#2541E6' },
];

export default function WorkerDocs() {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.sm }}>
        <Text style={{ fontSize: FontSize.xxl, fontFamily: Fonts.bold, color: colors.text, letterSpacing: -0.5 }}>Documentation</Text>
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, fontFamily: Fonts.regular, marginTop: 2 }}>NDIS-compliant care records</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {DOC_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md, marginBottom: Spacing.sm }, Shadow.xs]}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.8}
            accessibilityLabel={item.label}
          >
            <View style={{ width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: item.color + '20', alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md }}>
              <Ionicons name={item.icon as any} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.semibold, color: colors.text }}>{item.label}</Text>
              <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 2 }}>{item.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
