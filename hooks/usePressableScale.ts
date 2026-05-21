import { useRef } from 'react';
import { Animated } from 'react-native';
import { useReduceMotion } from './useReduceMotion';

/**
 * iOS-style press feedback for a Pressable / TouchableOpacity:
 * spring-scales the wrapped view and (optionally) tints the
 * background like a UITableViewCell highlight. Respects the
 * Reduce Motion accessibility setting — when on, sets the
 * pressed/released values instantly rather than animating.
 *
 * Usage:
 *   const press = usePressableScale();
 *   <Animated.View style={{ transform: press.transform, backgroundColor: press.bgColor }}>
 *     <TouchableOpacity onPressIn={press.onPressIn} onPressOut={press.onPressOut}>
 *       …
 *     </TouchableOpacity>
 *   </Animated.View>
 */
export function usePressableScale(opts: { pressedScale?: number; highlight?: boolean } = {}) {
  const pressedScale = opts.pressedScale ?? 0.97;
  const highlight = opts.highlight ?? false;

  const scale = useRef(new Animated.Value(1)).current;
  const bg = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();

  const onPressIn = () => {
    if (reduceMotion) {
      scale.setValue(pressedScale);
      bg.setValue(1);
      return;
    }
    Animated.spring(scale, { toValue: pressedScale, useNativeDriver: !highlight, damping: 14 }).start();
    if (highlight) {
      Animated.timing(bg, { toValue: 1, duration: 100, useNativeDriver: false }).start();
    }
  };

  const onPressOut = () => {
    if (reduceMotion) {
      scale.setValue(1);
      bg.setValue(0);
      return;
    }
    Animated.spring(scale, { toValue: 1, useNativeDriver: !highlight, damping: 14 }).start();
    if (highlight) {
      Animated.timing(bg, { toValue: 0, duration: 160, useNativeDriver: false }).start();
    }
  };

  const bgColor = highlight
    ? bg.interpolate({
        inputRange: [0, 1],
        outputRange: ['transparent', 'rgba(60,60,67,0.06)'],
      })
    : ('transparent' as const);

  return {
    transform: [{ scale }] as { scale: Animated.Value }[],
    bgColor,
    onPressIn,
    onPressOut,
  };
}
