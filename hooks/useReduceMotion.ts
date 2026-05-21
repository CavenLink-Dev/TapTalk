import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Live subscription to the OS "Reduce Motion" accessibility setting.
 * When this returns `true`, animated effects (parallax, scale-spring,
 * decorative transitions) should be skipped or replaced with an
 * instantaneous state change.
 *
 * iOS exposes Settings > Accessibility > Motion > Reduce Motion;
 * Android exposes Settings > Accessibility > Remove animations.
 */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => { if (mounted) setReduce(v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { mounted = false; sub.remove(); };
  }, []);

  return reduce;
}

/**
 * Live subscription to the OS "VoiceOver / TalkBack enabled" state.
 * Use this to suppress decorative animations that interfere with screen
 * readers, or to expand pictogram alt-text.
 */
export function useScreenReaderEnabled(): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((v) => { if (mounted) setOn(v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => { mounted = false; sub.remove(); };
  }, []);

  return on;
}
