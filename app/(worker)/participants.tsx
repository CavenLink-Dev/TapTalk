/**
 * TapTalk — Worker Participants (Clients) Screen
 * Lists assigned participants for this worker's business.
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { Fonts, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import type { BusinessClient } from '@/types/database';

export default function WorkerParticipants() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [clients, setClients] = useState<BusinessClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const businessId = (profile as any)?.support_worker_business_id ?? (profile as any)?.business_id;

  async function load() {
    if (!businessId) { setLoading(false); return; }
    const { data } = await supabase
      .from('business_clients')
      .select('*')
      .eq('business_id', businessId)
      .neq('status', 'discharged')
      .order('full_name', { ascending: true });
    setClients(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => { load(); }, [businessId]);

  const filtered = clients.filter((c) =>
    !search || c.full_name.toLowerCase().includes(search.toLowerCase()) || c.ndis_number?.includes(search)
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.sm }}>
        <Text style={{ fontSize: FontSize.xxl, fontFamily: Fonts.bold, color: colors.text, letterSpacing: -0.5 }}>Clients</Text>
        <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, marginTop: Spacing.sm, paddingHorizontal: Spacing.sm }, Shadow.xs]}>
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search clients…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, paddingVertical: 10, paddingLeft: 8, fontFamily: Fonts.regular, fontSize: FontSize.sm, color: colors.text }}
            accessibilityLabel="Search clients"
          />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          [...Array(6)].map((_, i) => <View key={i} style={{ height: 68, borderRadius: Radius.md, backgroundColor: colors.surface, marginBottom: Spacing.xs }} />)
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 64 }}>
            <Ionicons name="people-outline" size={40} color={colors.textMuted} />
            <Text style={{ fontSize: FontSize.lg, fontFamily: Fonts.semibold, color: colors.text, marginTop: Spacing.sm }}>No clients found</Text>
          </View>
        ) : (
          filtered.map((client) => {
            const initials = client.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
            return (
              <TouchableOpacity
                key={client.id}
                style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: Spacing.xs, padding: Spacing.sm }, Shadow.xs]}
                onPress={() => router.push(`/(worker)/participant-detail?id=${client.id}`)}
                activeOpacity={0.8}
                accessibilityLabel={`View ${client.full_name}`}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.sm }}>
                  <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.bold, color: colors.primary }}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.semibold, color: colors.text }}>{client.full_name}</Text>
                  <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 2 }}>
                    {client.primary_disability || 'NDIS Participant'}
                    {client.ndis_number ? `  ·  ${client.ndis_number}` : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
