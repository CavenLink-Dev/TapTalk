import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  SafeAreaView, ActivityIndicator, Modal, Switch,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, Fonts, MaxFontScale } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/lib/theme';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import { confirmDestructive } from '@/lib/actionSheet';
import SheetGrabber from '@/components/SheetGrabber';

interface ShareRecord {
  id: string;
  owner_id: string;
  invitee_email: string;
  permissions: string[];
  expires_at: string;
  created_at: string;
  status?: 'pending' | 'active' | 'revoked' | 'expired' | null;
  invite_token?: string | null;
}

const PERMISSION_OPTIONS = [
  { key: 'view_boards', label: 'View Boards', icon: 'grid-outline' },
  { key: 'view_phrases', label: 'View Phrases', icon: 'chatbubble-outline' },
  { key: 'view_routines', label: 'View Routines', icon: 'calendar-outline' },
  { key: 'view_emotions', label: 'View Emotions', icon: 'happy-outline' },
  { key: 'view_analytics', label: 'View Analytics', icon: 'bar-chart-outline' },
];

const EXPIRY_OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
];

export default function ShareScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const [shares, setShares] = useState<ShareRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePermissions, setInvitePermissions] = useState<Record<string, boolean>>({
    view_boards: true,
    view_phrases: true,
    view_routines: false,
    view_emotions: false,
    view_analytics: false,
  });
  const [inviteExpiry, setInviteExpiry] = useState(7);
  const [sending, setSending] = useState(false);

  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    header: { backgroundColor: colors.surface, borderBottomColor: colors.border },
    backText: { color: colors.primary },
    title: { color: colors.text },
    infoBanner: { backgroundColor: colors.primaryLight },
    infoTitle: { color: colors.primaryDark },
    infoDesc: { color: colors.primaryDark },
    sectionTitle: { color: colors.textMuted },
    emptyCard: { backgroundColor: colors.surface, borderColor: colors.border },
    emptyTitle: { color: colors.textSecondary },
    emptyDesc: { color: colors.textMuted },
    shareCard: { backgroundColor: colors.surface, borderColor: colors.border },
    shareCardExpired: { borderColor: colors.textMuted },
    shareAvatar: { backgroundColor: colors.secondary },
    shareInitial: { color: colors.white },
    shareEmail: { color: colors.text },
    shareExpiry: { color: colors.textMuted },
    shareExpiryExpired: { color: colors.danger },
    permBadge: { backgroundColor: colors.primaryLight },
    permBadgeText: { color: colors.primaryDark },
    shareActionBtn: { borderColor: colors.border },
    shareActionText: { color: colors.textSecondary },
    revokeBtn: { borderColor: colors.danger + '60' },
    revokeText: { color: colors.danger },
    inviteBtn: { backgroundColor: colors.primary },
    inviteBtnText: { color: colors.white },
    privacyNote: { backgroundColor: colors.surface, borderColor: colors.border },
    privacyText: { color: colors.textMuted },
    modalContainer: { backgroundColor: colors.background },
    modalHeader: { backgroundColor: colors.surface, borderBottomColor: colors.border },
    modalCancel: { color: colors.primary },
    modalTitle: { color: colors.text },
    fieldLabel: { color: colors.textSecondary },
    input: { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface },
    permList: { backgroundColor: colors.surface, borderColor: colors.border },
    permRow: { borderBottomColor: colors.border },
    permLabel: { color: colors.text },
    expiryChip: { borderColor: colors.border, backgroundColor: colors.surface },
    expiryChipActive: { borderColor: colors.primary, backgroundColor: colors.primary + '15' },
    expiryChipText: { color: colors.textSecondary },
    expiryChipTextActive: { color: colors.primary },
    sendBtn: { backgroundColor: colors.primary },
    sendBtnText: { color: colors.white },
  }), [colors]);

  const loadShares = useCallback(async () => {
    if (!session?.user.id) return;
    const { data } = await supabase
      .from('clinician_shares')
      .select('*')
      .eq('owner_id', session.user.id)
      .order('created_at', { ascending: false });
    if (data) setShares(data as ShareRecord[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => { loadShares(); }, [loadShares]);

  const togglePermission = (key: string) => {
    Haptics.selectionAsync();
    setInvitePermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sendInvite = async () => {
    if (!inviteEmail.trim() || !/\S+@\S+\.\S+/.test(inviteEmail)) {
      toast.error('Invalid email', { description: 'Please enter a valid email address.' });
      return;
    }
    const selectedPermissions = Object.entries(invitePermissions)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (selectedPermissions.length === 0) {
      toast.error('No permissions', { description: 'Please select at least one permission.' });
      return;
    }

    setSending(true);
    try {
      // Hand off the invite to the `invite-clinician` Edge Function so we can
      // create the row with the service role, generate a signed invite token,
      // and email the clinician. Falls back to a direct insert if the Edge
      // Function is not deployed yet (local dev / first-run).
      const { data: invokeData, error: invokeError } = await supabase.functions.invoke(
        'invite-clinician',
        {
          body: {
            invitee_email: inviteEmail.trim().toLowerCase(),
            permissions: selectedPermissions,
            expires_in_days: inviteExpiry,
          },
        },
      );

      if (invokeError) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + inviteExpiry);

        const { error } = await supabase.from('clinician_shares').insert({
          owner_id: session?.user.id,
          invitee_email: inviteEmail.trim().toLowerCase(),
          permissions: selectedPermissions,
          expires_at: expiresAt.toISOString(),
          status: 'pending',
        });
        if (error) throw error;
      } else if (invokeData && (invokeData as { error?: string }).error) {
        throw new Error((invokeData as { error: string }).error);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success('Invite sent', {
        description: `${inviteEmail.trim()} has been invited to view your data for ${inviteExpiry} days.`,
      });
      setShowInvite(false);
      setInviteEmail('');
      loadShares();
    } catch (err: unknown) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const msg = err instanceof Error ? err.message : 'Could not send invite. Please try again.';
      toast.error('Error', { description: msg });
    } finally {
      setSending(false);
    }
  };

  const revokeShare = (share: ShareRecord) => {
    confirmDestructive({
      title: 'Revoke Access',
      message: `Remove ${share.invitee_email}'s access to your data?`,
      destructiveLabel: 'Revoke',
      onConfirm: async () => {
        // Soft-revoke so the audit trail is preserved.
        await supabase
          .from('clinician_shares')
          .update({ status: 'revoked' })
          .eq('id', share.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        loadShares();
      },
    });
  };

  const shareViaSystem = async (share: ShareRecord) => {
    const baseUrl = process.env.EXPO_PUBLIC_INVITE_BASE_URL ?? 'https://TapTalk.app/invite';
    const inviteLink = share.invite_token ? `${baseUrl}?t=${share.invite_token}` : null;
    const expires = new Date(share.expires_at).toLocaleDateString('en-AU');
    const perms = share.permissions.map((p) => p.replace('view_', '')).join(', ');
    const lines = [
      `Hi,`,
      ``,
      `I've shared my TapTalk communication data with you.`,
      ``,
      `Permissions: ${perms}`,
      `Expires: ${expires}`,
      inviteLink ? `Accept the invite: ${inviteLink}` : null,
      ``,
      `TapTalk - Your voice, your way`,
    ].filter((l): l is string => l !== null);
    const message = lines.join('\n');

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      toast.success('Share details ready', { description: message });
      return;
    }

    // expo-sharing requires a file URI; write a .txt file to cache and share it.
    try {
      const file = new File(Paths.cache, `TapTalk-invite-${share.id}.txt`);
      file.create({ overwrite: true });
      file.write(message);
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/plain',
        dialogTitle: 'Share TapTalk invite',
      });
    } catch {
      toast.success('Share details ready', { description: message });
    }
  };

  const isExpired = (expiresAt: string) => new Date(expiresAt) < new Date();

  const daysUntilExpiry = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]}>
      {/* Header */}
      <View style={[styles.header, themed.header]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={[styles.backText, themed.backText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >Share Access</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Info banner */}
        <View style={[styles.infoBanner, themed.infoBanner]}>
          <Ionicons name="link-outline" size={18} color={colors.textSecondary} />
          <View style={styles.infoContent}>
            <Text style={[styles.infoTitle, themed.infoTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Clinician & Caregiver Sharing</Text>
            <Text style={[styles.infoDesc, themed.infoDesc]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              Invite your speech pathologist, support worker, or caregiver to view your communication data. They get read-only access - they cannot change your boards or settings.
            </Text>
          </View>
        </View>

        {/* Active shares */}
        <Text style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Active Shares</Text>
        {loading ? (
        <View style={{ padding: 24, gap: 12 }}>
          {[0,1,2,3,4].map(i => <CardRowSkeleton key={i} />)}
        </View>
      ) : shares.length === 0 ? (
          <View style={[styles.emptyCard, themed.emptyCard]}>
            <Ionicons name="people-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, themed.emptyTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >No active shares</Text>
            <Text style={[styles.emptyDesc, themed.emptyDesc]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              Invite a clinician or caregiver to view your communication data.
            </Text>
          </View>
        ) : (
          shares.map((share) => {
            const expired = isExpired(share.expires_at) || share.status === 'revoked';
            return (
              <View
                key={share.id}
                style={[
                  styles.shareCard,
                  themed.shareCard,
                  expired && styles.shareCardExpired,
                  expired && themed.shareCardExpired,
                ]}
              >
                <View style={styles.shareTop}>
                  <View style={[styles.shareAvatar, themed.shareAvatar]}>
                    <Text style={[styles.shareInitial, themed.shareInitial]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                      {share.invitee_email.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.shareInfo}>
                    <Text style={[styles.shareEmail, themed.shareEmail]} numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                      {share.invitee_email}
                    </Text>
                    <Text style={[styles.shareExpiry, themed.shareExpiry, expired && themed.shareExpiryExpired]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                      {share.status === 'revoked'
                        ? 'Revoked'
                        : isExpired(share.expires_at)
                          ? 'Expired'
                          : `Expires in ${daysUntilExpiry(share.expires_at)} days`}
                    </Text>
                  </View>
                </View>

                {/* Permission badges */}
                <View style={styles.permBadges}>
                  {share.permissions.map((perm) => {
                    const opt = PERMISSION_OPTIONS.find((o) => o.key === perm);
                    return (
                      <View key={perm} style={[styles.permBadge, themed.permBadge]}>
                        <Text style={[styles.permBadgeText, themed.permBadgeText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                          {opt?.icon} {opt?.label ?? perm}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Actions */}
                <View style={styles.shareActions}>
                  <TouchableOpacity
                    style={[styles.shareActionBtn, themed.shareActionBtn]}
                    onPress={() => shareViaSystem(share)}
                    accessibilityRole="button"
                    accessibilityLabel="Share invite details"
                  >
                    <Text style={[styles.shareActionText, themed.shareActionText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Share</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.shareActionBtn, themed.shareActionBtn, styles.revokeBtn, themed.revokeBtn]}
                    onPress={() => revokeShare(share)}
                    accessibilityRole="button"
                    accessibilityLabel={`Revoke access for ${share.invitee_email}`}
                  >
                    <Text style={[styles.shareActionText, styles.revokeText, themed.revokeText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Revoke</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Invite button */}
        <TouchableOpacity
          style={[styles.inviteBtn, themed.inviteBtn]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShowInvite(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Invite someone to view your data"
        >
          <Text style={[styles.inviteBtnText, themed.inviteBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >+ Invite Clinician or Caregiver</Text>
        </TouchableOpacity>

        {/* Privacy note */}
        <View style={[styles.privacyNote, themed.privacyNote]}>
          <Text style={[styles.privacyText, themed.privacyText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Shared data is protected under the Privacy Act 1988 and Australian Privacy Principles. You can revoke access at any time.
          </Text>
        </View>
      </ScrollView>

      {/* Invite modal */}
      <Modal
        visible={showInvite}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowInvite(false)}
      >
        <SafeAreaView style={[styles.modalContainer, themed.modalContainer]}>
          <SheetGrabber />
          <View style={[styles.modalHeader, themed.modalHeader]}>
            <TouchableOpacity
              onPress={() => setShowInvite(false)}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <Text style={[styles.modalCancel, themed.modalCancel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, themed.modalTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >New Invite</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            {/* Email */}
            <Text style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Email address</Text>
            <TextInput
              style={[styles.input, themed.input]}
              value={inviteEmail}
              onChangeText={setInviteEmail}
              placeholder="clinician@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel="Invitee email address"
            />

            {/* Permissions */}
            <Text style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Permissions</Text>
            <View style={[styles.permList, themed.permList]}>
              {PERMISSION_OPTIONS.map((opt) => (
                <View key={opt.key} style={[styles.permRow, themed.permRow]}>
                  <Text style={styles.permIcon}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{opt.icon}</Text>
                  <Text style={[styles.permLabel, themed.permLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{opt.label}</Text>
                  <Switch
                    value={invitePermissions[opt.key] ?? false}
                    onValueChange={() => togglePermission(opt.key)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.white}
                    ios_backgroundColor={colors.border}
                    accessibilityLabel={opt.label}
                  />
                </View>
              ))}
            </View>

            {/* Expiry */}
            <Text style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Access duration</Text>
            <View style={styles.expiryRow}>
              {EXPIRY_OPTIONS.map((opt) => {
                const active = inviteExpiry === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.expiryChip,
                      themed.expiryChip,
                      active && styles.expiryChipActive,
                      active && themed.expiryChipActive,
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setInviteExpiry(opt.value);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={opt.label}
                  >
                    <Text style={[
                      styles.expiryChipText,
                      themed.expiryChipText,
                      active && styles.expiryChipTextActive,
                      active && themed.expiryChipTextActive,
                    ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Send */}
            <TouchableOpacity
              style={[styles.sendBtn, themed.sendBtn, sending && styles.sendBtnDisabled]}
              onPress={sendInvite}
              disabled={sending}
              accessibilityRole="button"
              accessibilityLabel="Send invite"
            >
              {sending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={[styles.sendBtnText, themed.sendBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Send Invite</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: { minWidth: 64, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
  backText: { fontFamily: Fonts.medium, fontSize: FontSize.md },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
  scroll: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  infoBanner: {
    flexDirection: 'row',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    alignItems: 'flex-start',
  },
  infoIcon: { fontSize: 24 },
  infoContent: { flex: 1 },
  infoTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.md, marginBottom: 4 },
  infoDesc: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: 20 },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  emptyCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.sm },
  emptyTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg, marginBottom: 4 },
  emptyDesc: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center', lineHeight: 20 },
  shareCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  shareCardExpired: { opacity: 0.6 },
  shareTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  shareAvatar: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  shareInitial: { fontSize: FontSize.lg, fontFamily: Fonts.bold },
  shareInfo: { flex: 1 },
  shareEmail: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  shareExpiry: { fontFamily: Fonts.regular, fontSize: FontSize.xs, marginTop: 2 },
  permBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.sm },
  permBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  permBadgeText: { fontFamily: Fonts.regular, fontSize: FontSize.xs },
  shareActions: { flexDirection: 'row', gap: Spacing.sm },
  shareActionBtn: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareActionText: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
  revokeBtn: {},
  revokeText: {},
  inviteBtn: {
    borderRadius: Radius.lg,
    minHeight: MIN_TOUCH_TARGET + 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  inviteBtnText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  privacyNote: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
  },
  privacyText: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: 20 },
  // Modal
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  modalCancel: { fontFamily: Fonts.medium, fontSize: FontSize.md },
  modalTitle: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
  modalContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  fieldLabel: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    marginBottom: Spacing.xs,
    marginTop: Spacing.md,
  },
  input: {
    borderWidth: 2,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    minHeight: MIN_TOUCH_TARGET,
  },
  permList: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  permIcon: { fontSize: 20, width: 28 },
  permLabel: { flex: 1, fontFamily: Fonts.medium, fontSize: FontSize.md },
  expiryRow: { flexDirection: 'row', gap: Spacing.sm },
  expiryChip: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: Radius.full,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expiryChipActive: {},
  expiryChipText: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  expiryChipTextActive: { fontFamily: Fonts.semibold },
  sendBtn: {
    borderRadius: Radius.lg,
    minHeight: MIN_TOUCH_TARGET + 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  sendBtnDisabled: { opacity: 0.6 },
  sendBtnText: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
});
