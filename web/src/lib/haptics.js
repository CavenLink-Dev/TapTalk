/**
 * Haptics — tiny cross-platform haptic feedback helper.
 * Uses navigator.vibrate where available (Android/Chrome).
 * On iOS Safari, vibrate is a no-op; the spring scale CSS provides the felt feedback instead.
 */
const can = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export const haptics = {
  light:   () => { if (can()) navigator.vibrate(8);  },
  medium:  () => { if (can()) navigator.vibrate(14); },
  heavy:   () => { if (can()) navigator.vibrate(22); },
  success: () => { if (can()) navigator.vibrate([10, 40, 14]); },
  warning: () => { if (can()) navigator.vibrate([18, 60, 18]); },
  error:   () => { if (can()) navigator.vibrate([24, 40, 24, 40, 24]); },
  selection: () => { if (can()) navigator.vibrate(5); },
};