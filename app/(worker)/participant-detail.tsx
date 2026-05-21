/**
 * TapTalk — Worker Participant Detail
 * Shows a BusinessClient's full care summary.
 * Uses business_clients table (migration 011).
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { Fonts, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import type { BusinessClient } from '@/types/database';

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={{ marginBottom: Spacing.sm }}>
      <Text style={{ fontSize: 11, fontFamily: Fonts.semibold, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 3 }}>{label}</Text>
      <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, lineHeight: 20 }}>{value}</Text>
    </View>
  );
}

export default function WorkerParticipantDetail() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [client, setClient] = useState<BusinessClient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    supabase.from('business_clients').select('*').eq('id', id).single()
      .then(({ data }) => { setClient(data); setLoading(false); });
  }, [id]);

  if (loading) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );

  if (!client) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TouchableOpacity onPress={() => router.back()} style={{ padding: Spacing.lg, flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="chevron-back" size={24} color={colors.primary} />
        <Text style={{ color: colors.primary, fontFamily: Fonts.medium, marginLeft: 4 }}>Back</Text>
      </TouchableOpacity>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textSecondary, fontFamily: Fonts.regular }}>Client not found.</Text>
      </View>
    </SafeAreaView>
  );

  const initials = client.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  const sections: Array<{ title: string; rows: Array<{ label: string; value: string | null | undefined }> }> = [
    {
      title: 'Personal',
      rows: [
        { label: 'NDIS Number',   value: client.ndis_number },
        { label: 'Date of Birth', value: client.date_of_birth ? new Date(client.date_of_birth).toLocaleDateString('en-AU') : null },
        { label: 'Gender',        value: client.gender },
        { label: 'Address',       value: client.address },
        { label: 'Phone',         value: client.phone },
      ],
    },
    {
      title: 'Support Needs',
      rows: [
        { label: 'Primary Disability',  value: client.primary_disability },
        { label: 'Communication Needs', value: client.communication_needs },
        { label: 'Allergies',           value: client.allergies },
        { label: 'Medications',         value: client.medications },
        { label: 'Notes',               value: client.notes },
      ],
    },
    {
      title: 'NDIS Plan',
      rows: [
        { label: 'Plan Management', value: client.plan_management_type?.replace(/_/g, ' ') },
        { label: 'Plan Manager',    value: client.plan_manager_name },
        { label: 'Plan Start',      value: client.plan_start_date ? new Date(client.plan_start_date).toLocaleDateString('en-AU') : null },
        { label: 'Plan End',        value: client.plan_end_date   ? new Date(client.plan_end_date).toLocaleDateString('en-AU')   : null },
      ],
    },
    {
      title: 'Emergency Contact',
      rows: [
        { label: 'Name',         value: client.primary_contact_name },
        { label: 'Relationship', value: client.primary_contact_relationship },
        { label: 'Phone',        value: client.primary_contact_phone },
      ],
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Nav */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.sm }}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: FontSize.lg, fontFamily: Fonts.semibold, color: colors.text, marginLeft: 4 }} numberOfLines={1}>
          {client.full_name}
        </Text>
        {(client.behaviour_support_plan || client.restrictive_practices) && (
          <View style={{ backgroundColor: '#FF3B3020', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.sm }}>
            <Text style={{ fontSize: 11, fontFamily: Fonts.bold, color: '#FF3B30' }}>BSP Active</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        {/* Avatar hero */}
        <View style={[{ backgroundColor: colors.primary, borderRadius: Radius.xl, padding: Spacing.lg, alignItems: 'center', marginBottom: Spacing.lg }, Shadow.md]}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm }}>
            <Text style={{ fontSize: 28, fontFamily: Fonts.bold, color: '#fff' }}>{initials}</Text>
          </View>
          <Text style={{ fontSize: 22, fontFamily: Fonts.bold, color: '#fff', letterSpacing: -0.5 }}>
            {client.preferred_name ?? client.full_name}
          </Text>
          <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
            {client.primary_disability ?? 'NDIS Participant'}
          </Text>
        </View>

        {/* Action buttons */}
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg }}>
          {[
            { label: 'Log Incident', icon: 'warning-outline', color: '#FF3B30', route: '/(worker)/incidents' },
            { label: 'View Goals',   icon: 'target-outline',  color: '#12B886', route: '/(worker)/goals' },
            { label: 'Comms Log',   icon: 'chatbubbles-outline', color: colors.primary, route: '/(worker)/communications' },
          ].map((btn) => (
            <TouchableOpacity
              key={btn.label}
              style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: Spacing.sm }, Shadow.xs]}
              onPress={() => router.push(btn.route as any)}
              activeOpacity={0.8}
              accessibilityLabel={btn.label}
            >
              <Ionicons name={btn.icon as any} size={20} color={btn.color} />
              <Text style={{ fontSize: 11, fontFamily: Fonts.medium, color: colors.text, marginTop: 4, textAlign: 'center' }}>{btn.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Data sections */}
        {sections.map((section) => {
          const hasValues = section.rows.some((r) => r.value);
          if (!hasValues) return null;
          return (
            <View key={section.title} style={[{ backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md, marginBottom: Spacing.sm }, Shadow.xs]}>
              <Text style={{ fontSize: 11, fontFamily: Fonts.bold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm }}>
                {section.title}
              </Text>
              {section.rows.map((row) => (
                <Row key={row.label} label={row.label} value={row.value} />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
