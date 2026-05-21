import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Live subscription to the iOS "Reduce Transparency" accessibility setting.
 * When this returns `true`, frosted/blurred UI surfaces (BlurView tab bars,
 * speech bar, modal sheets) must fall back to solid grouped backgrounds.
 *
 * iOS exposes Settings > Accessibility > Display & Text Size > Reduce Transparency.
 * Android has no direct equivalent — always returns false there.
 */
export function useReduceTransparency(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let mounted = true;
    // @ts-ignore — RN typings missing on some versions
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then((v: boolean) => { if (mounted) setReduce(!!v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      // @ts-ignore — event typing
      'reduceTransparencyChanged',
      setReduce,
    );
    return () => { mounted = false; sub.remove(); };
  }, []);

  return reduce;
}
