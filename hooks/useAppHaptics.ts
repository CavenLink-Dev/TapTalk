import { useMemo } from 'react';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '@/store/appStore';
import { useScreenReaderEnabled } from './useReduceMotion';

/**
 * Haptics wrapper that respects the user's "Haptic feedback" preference
 * (Settings → Display & Text). Returns a stable set of fire-and-forget
 * helpers so callers don't have to gate on the preference manually.
 *
 * Each function returns `void` and silently catches errors — haptics
 * must NEVER block UI flow (e.g. button navigation).
 */
export function useAppHaptics() {
  const enabled = useAppStore((s) => s.hapticsEnabled);
  const screenReader = useScreenReaderEnabled();

  // When VoiceOver/TalkBack is on, skip haptics — the screen reader's own
  // audio cues already give the user feedback and stacking haptics is noisy.
  const active = enabled && !screenReader;

  return useMemo(() => ({
    /** Light tick — for tile presses, switch toggles. */
    tap: () => {
      if (!active) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    },
    /** Medium thud — for primary buttons (Speak, Save). */
    press: () => {
      if (!active) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
    /** Heavy thud — for destructive confirmations. */
    heavy: () => {
      if (!active) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    },
    /** Sharp double-tap pattern — confirms a successful action. */
    success: () => {
      if (!active) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    },
    /** Three-pulse pattern — surfaces an error or invalid action. */
    error: () => {
      if (!active) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    },
    /** Two-pulse pattern — non-blocking warnings. */
    warn: () => {
      if (!active) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    },
    /** Subtle selection click — for picker / segmented control changes. */
    select: () => {
      if (!active) return;
      Haptics.selectionAsync().catch(() => {});
    },
  }), [active]);
}
