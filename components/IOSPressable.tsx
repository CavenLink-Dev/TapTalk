/**
 * IOSPressable - iOS-native spring-animated pressable wrapper.
 * Wraps any child with scale feedback, haptics, and a spring restore animation.
 * Respects Reduce Motion.
 *
 * Uses Pressable (New Architecture / Fabric compatible) instead of the
 * deprecated TouchableOpacity which throws "ViewConfig not found" on RN 0.76+.
 *
 * Usage:
 *   <IOSPressable onPress={...} style={styles.btn}>
 *     <Text>Tap me</Text>
 *   </IOSPressable>
 */

import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type HapticStyle = 'light' | 'medium' | 'heavy' | 'select' | 'success' | 'error' | 'none';

interface IOSPressableProps extends Omit<PressableProps, 'style'> {
  /** How much to shrink on press (default 0.965) */
  pressedScale?: number;
  /** Haptic pattern to fire on press (default 'light') */
  haptic?: HapticStyle;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export default function IOSPressable({
  pressedScale = 0.965,
  haptic = 'light',
  onPress,
  onPressIn,
  onPressOut,
  children,
  style,
  disabled,
  ...rest
}: IOSPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  const springIn = () => {
    if (reduceMotion) { scale.setValue(pressedScale); return; }
    Animated.spring(scale, {
      toValue: pressedScale,
      useNativeDriver: true,
      damping: 13,
      stiffness: 260,
      mass: 0.8,
    }).start();
  };

  const springOut = () => {
    if (reduceMotion) { scale.setValue(1); return; }
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 13,
      stiffness: 260,
      mass: 0.8,
    }).start();
  };

  const fireHaptic = () => {
    if (disabled) return;
    switch (haptic) {
      case 'light':   Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); break;
      case 'medium':  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); break;
      case 'heavy':   Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); break;
      case 'select':  Haptics.selectionAsync(); break;
      case 'success': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); break;
      case 'error':   Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); break;
      default: break;
    }
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        style={{ alignSelf: 'stretch' }}
        onPressIn={(e) => { springIn(); onPressIn?.(e); }}
        onPressOut={(e) => { springOut(); onPressOut?.(e); }}
        onPress={(e) => { fireHaptic(); onPress?.(e); }}
        disabled={disabled}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
