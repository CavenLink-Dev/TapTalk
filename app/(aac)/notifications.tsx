import { CardRowSkeleton } from '@/components/SkeletonLoader';
import { Fonts, FontSize, MIN_TOUCH_TARGET, Radius, Spacing, MaxFontScale } from '@/constants/theme';
import { areNotificationsAvailableInCurrentRuntime, registerPushToken } from '@/lib/notifications';
import { showActionSheet } from '@/lib/actionSheet';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const PREFS_KEY = 'notificationPrefs';

interface NotifPrefs {
  routineReminders: boolean;
  medicationReminders: boolean;
  appointmentReminders: boolean;
  boardUpdates: boolean;
  encouragement: boolean;
  subscriptionReminders: boolean;
  quietHours: boolean;
}

const DEFAULT_PREFS: NotifPrefs = {
  routineReminders: true,
  medicationReminders: true,
  appointmentReminders: true,
  boardUpdates: true,
  encouragement: true,
  subscriptionReminders: true,
  quietHours: true,
};

const NOTIF_ROWS: { key: keyof NotifPrefs; label: string; description: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'routineReminders',     label: 'Routine Reminders',     description: "Daily reminders when it's time to start your routines.",   icon: 'calendar' },
  { key: 'medicationReminders',  label: 'Medication Reminders',  description: 'Alerts when a scheduled medication is due.',               icon: 'medkit' },
  { key: 'appointmentReminders', label: 'Appointment Reminders', description: 'Notified the day before and one hour before appointments.', icon: 'time' },
  { key: 'boardUpdates',         label: 'Board Updates',         description: 'Notified when a caregiver updates your symbol board.',      icon: 'grid' },
  { key: 'encouragement',        label: 'Encouragement',         description: 'Celebrate communication milestones throughout the day.',    icon: 'sparkles' },
  { key: 'subscriptionReminders',label: 'Subscription Reminders',description: 'Notified 3 days before your subscription renews.',          icon: 'card' },
  { key: 'quietHours',           label: 'Quiet Hours (8pm-8am)', description: 'Silence all notifications outside waking hours.',           icon: 'moon' },
];

export default function NotificationsScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  const [permissionStatus, setPermissionStatus] = useState<string>('undetermined');
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [registeringPush, setRegisteringPush] = useState(false);
  const [loading, setLoading] = useState(true);
  const themed = useMemo(() => StyleSheet.create({
    safe: { backgroundColor: colors.background },
    header: { borderBottomColor: colors.border, backgroundColor: colors.surface },
    backText: { color: colors.primary },
    title: { color: colors.text },
    permissionBanner: { backgroundColor: colors.primary + '15', borderColor: colors.primary + '40' },
    permissionTitle: { color: colors.primary },
    permissionBody: { color: colors.textSecondary },
    permissionArrow: { color: colors.primary },
    sectionHeader: { color: colors.textMuted },
    card: { backgroundColor: colors.surface, borderColor: colors.border },
    prefLabel: { color: colors.text },
    prefDesc: { color: colors.textSecondary },
    divider: { backgroundColor: colors.border },
    footer: { color: colors.textMuted },
  }), [colors]);

  const loadPrefs = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(PREFS_KEY);
      if (stored) {
        const parsed: Partial<NotifPrefs> = JSON.parse(stored);
        setPrefs({ ...DEFAULT_PREFS, ...parsed });
      }
    } catch {
      // use defaults
    }
    if (Platform.OS === 'web') {
      setPermissionStatus('unsupported');
      setLoading(false);
      return;
    }
    if (!areNotificationsAvailableInCurrentRuntime()) {
      setPermissionStatus('development-build-required');
      setLoading(false);
      return;
    }
    const Notifications = await import('expo-notifications');
    const { status } = await Notifications.getPermissionsAsync();
    setPermissionStatus(status);
    const tokenData = await AsyncStorage.getItem('expoPushToken').catch(() => null);
    if (tokenData) setPushToken(tokenData);
    setLoading(false);
  }, []);

  useEffect(() => { loadPrefs(); }, [loadPrefs]);

  const savePrefs = async (next: NotifPrefs) => {
    setPrefs(next);
    try {
      await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // non-fatal
    }
  };

  const toggle = (key: keyof NotifPrefs) => {
    Haptics.selectionAsync();
    savePrefs({ ...prefs, [key]: !prefs[key] });
  };

  const requestPermissions = async () => {
    if (Platform.OS === 'web') {
      toast.error('Notifications unavailable on web', { description: 'Reminder notifications are available in the iOS and Android app.' });
      return;
    }
    if (!areNotificationsAvailableInCurrentRuntime()) {
      toast.error('Development build needed', { description: 'Expo Go cannot register VocaLink push notifications. Use a development build or installed app.' });
      return;
    }
    const Notifications = await import('expo-notifications');
    const { status } = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    setPermissionStatus(status);
    if (status === 'granted') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleReregisterPush();
    } else {
      showActionSheet({
        title: 'Notifications Disabled',
        message: 'To receive reminders, enable notifications for VocaLink in your device Settings.',
        options: [
          { label: 'Open Settings', onPress: () => Linking.openSettings() },
          { label: 'Cancel', style: 'cancel' },
        ],
      });
    }
  };

  const handleReregisterPush = async () => {
    if (registeringPush) return;
    setRegisteringPush(true);
    try {
      await registerPushToken();
      const tokenData = await AsyncStorage.getItem('expoPushToken').catch(() => null);
      if (tokenData) setPushToken(tokenData);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      toast.error('Registration failed', { description: 'Could not register for push notifications. Please try again later.' });
    } finally {
      setRegisteringPush(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, themed.safe]} edges={['top', 'left', 'right']}>
        <View style={{ padding: 20, gap: 14 }}>
          {[0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, themed.safe]} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={[styles.header, themed.header]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(aac)/more')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={[styles.backText, themed.backText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >Notifications</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Permission banner */}
        {permissionStatus !== 'granted' && (
          <TouchableOpacity
            style={[styles.permissionBanner, themed.permissionBanner]}
            onPress={requestPermissions}
            accessibilityRole="button"
            accessibilityLabel="Enable notifications"
          >
            <Ionicons name="notifications" size={28} color={colors.primary} />
            <View style={styles.permissionText}>
              <Text style={[styles.permissionTitle, themed.permissionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{permissionStatus === 'development-build-required' ? 'Development Build Needed' : 'Enable Notifications'}</Text>
              <Text style={[styles.permissionBody, themed.permissionBody]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{permissionStatus === 'development-build-required' ? 'Expo Go cannot register VocaLink push notifications. Use a development build or installed app.' : 'Tap to allow VocaLink to send reminders and updates.'}</Text>
            </View>
            <Text style={[styles.permissionArrow, themed.permissionArrow]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >›</Text>
          </TouchableOpacity>
        )}

        {/* Push token status card */}
        {permissionStatus === 'granted' && (
          <View style={[styles.card, themed.card, { marginBottom: Spacing.lg, padding: Spacing.md }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs }}>
              <Ionicons
                name={pushToken ? 'checkmark-circle' : 'alert-circle'}
                size={20}
                color={pushToken ? colors.success ?? '#34C759' : colors.warning ?? '#FF9500'}
              />
              <Text style={[styles.prefLabel, themed.prefLabel, { marginLeft: Spacing.xs, flex: 1 }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                {pushToken ? 'Push Notifications Active' : 'Push Notifications Not Registered'}
              </Text>
              <TouchableOpacity
                onPress={handleReregisterPush}
                disabled={registeringPush}
                accessibilityRole="button"
                accessibilityLabel="Re-register for push notifications"
              >
                {registeringPush
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <Text style={{ color: colors.primary, fontFamily: Fonts.medium, fontSize: FontSize.sm }}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                      {pushToken ? 'Refresh' : 'Register'}
                    </Text>
                }
              </TouchableOpacity>
            </View>
            {pushToken && (
              <Text style={[themed.prefDesc, { fontSize: FontSize.xs }]} numberOfLines={1} ellipsizeMode="middle"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                Token: {pushToken.replace('ExponentPushToken[', '').replace(']', '')}
              </Text>
            )}
          </View>
        )}

        {/* Preferences */}
        <Text style={[styles.sectionHeader, themed.sectionHeader]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Notification Settings</Text>
        <View style={[styles.card, themed.card]}>
          {NOTIF_ROWS.map((row, i) => (
            <View key={row.key}>
              <View style={styles.prefRow}>
                <View style={styles.prefLeft}>
                  <Ionicons name={row.icon} size={22} color={colors.primary} style={{ width: 28 }} />
                  <View style={styles.prefTextCol}>
                    <Text style={[styles.prefLabel, themed.prefLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{row.label}</Text>
                    <Text style={[styles.prefDesc, themed.prefDesc]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{row.description}</Text>
                  </View>
                </View>
                <Switch
                  value={prefs[row.key]}
                  onValueChange={() => toggle(row.key)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                  ios_backgroundColor={colors.border}
                  accessibilityLabel={row.label}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: prefs[row.key] }}
                />
              </View>
              {i < NOTIF_ROWS.length - 1 && <View style={[styles.divider, themed.divider]} />}
            </View>
          ))}
        </View>

        <Text style={[styles.footer, themed.footer]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          Routine reminders and local alerts run entirely on your device. Push notifications (when enabled) are routed via Expo's secure notification service.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    minWidth: 64,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  backText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    color: colors.primary,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.xl,
    color: colors.text,
  },
  scroll: {
    padding: Spacing.md,
    paddingBottom: 140,
  },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  permissionIcon: { fontSize: 28 },
  permissionText: { flex: 1 },
  permissionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    color: colors.primary,
    marginBottom: 2,
  },
  permissionBody: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textSecondary,
  },
  permissionArrow: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.xl,
    color: colors.primary,
  },
  sectionHeader: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET + 12,
  },
  prefLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  prefIcon: { fontSize: 22, width: 32, textAlign: 'center' },
  prefTextCol: { flex: 1 },
  prefLabel: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    color: colors.text,
    marginBottom: 2,
  },
  prefDesc: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: Spacing.md + 32 + Spacing.sm,
  },
  footer: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: Spacing.md,
  },
}), [colors]);
}
