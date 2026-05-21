/**
 * lib/actionSheet — iOS-native action sheet helper.
 *
 * Wraps `ActionSheetIOS.showActionSheetWithOptions` on iOS, which is a
 * proper UIAlertController action-sheet (sheet sliding up from the
 * bottom, supports destructive + cancel button styling, system blur).
 *
 * On Android, falls back to a Material-ish Alert with the same option
 * list so all calling code stays platform-agnostic.
 *
 * Usage:
 *   showActionSheet({
 *     title: 'Delete this cell?',
 *     message: 'This cannot be undone.',
 *     options: [
 *       { label: 'Delete', style: 'destructive', onPress: () => doDelete() },
 *       { label: 'Cancel', style: 'cancel' },
 *     ],
 *   });
 *
 * This is intentionally dependency-free (no @expo/react-native-action-sheet)
 * to avoid SDK / Expo Doctor churn — ActionSheetIOS is in core React Native.
 */

import { ActionSheetIOS, Alert, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export interface ActionSheetOption {
  label: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface ActionSheetConfig {
  title?: string;
  message?: string;
  options: ActionSheetOption[];
  /** Light haptic when sheet opens. Default true. */
  haptic?: boolean;
}

export function showActionSheet(cfg: ActionSheetConfig): void {
  if (cfg.haptic !== false) {
    Haptics.selectionAsync().catch(() => { /* ignore — haptics optional */ });
  }

  if (Platform.OS === 'ios') {
    const labels = cfg.options.map((o) => o.label);
    const cancelIndex      = cfg.options.findIndex((o) => o.style === 'cancel');
    const destructiveIndex = cfg.options.findIndex((o) => o.style === 'destructive');

    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: cfg.title,
        message: cfg.message,
        options: labels,
        cancelButtonIndex: cancelIndex >= 0 ? cancelIndex : undefined,
        destructiveButtonIndex: destructiveIndex >= 0 ? destructiveIndex : undefined,
        userInterfaceStyle: undefined, // follow system
      },
      (buttonIndex) => {
        const chosen = cfg.options[buttonIndex];
        if (!chosen) return;
        if (chosen.style === 'destructive') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        }
        chosen.onPress?.();
      },
    );
    return;
  }

  // Android fallback — Alert with the same buttons.
  Alert.alert(
    cfg.title ?? '',
    cfg.message,
    cfg.options.map((o) => ({
      text: o.label,
      style: o.style === 'destructive' ? 'destructive' : o.style === 'cancel' ? 'cancel' : 'default',
      onPress: o.onPress,
    })),
    { cancelable: true },
  );
}

/** Convenience for the common "Are you sure? Delete / Cancel" pattern. */
export function confirmDestructive(opts: {
  title: string;
  message?: string;
  destructiveLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
}): void {
  showActionSheet({
    title: opts.title,
    message: opts.message,
    options: [
      { label: opts.destructiveLabel, style: 'destructive', onPress: opts.onConfirm },
      { label: opts.cancelLabel ?? 'Cancel', style: 'cancel' },
    ],
  });
}
