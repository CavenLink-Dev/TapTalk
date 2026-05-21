// VocaLink SF Symbol Wrapper
// iOS: native SF Symbols via expo-symbols (hierarchical rendering when available).
// Android/web: Ionicons fallback via the provided ionicon name.
//
// Usage:
//   <Symbol sf="square.dashed" ionicon="grid-outline" size={24} color={Colors.primary} />
//
// Pass a SF Symbol name for `sf` and an Ionicons name for `ionicon`.
// The wrapper picks the right primitive at runtime - no per-call platform branching.

import React from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SymbolView, SymbolWeight } from 'expo-symbols';

type IonName = React.ComponentProps<typeof Ionicons>['name'];

export interface SymbolProps {
  /** SF Symbol name (iOS). e.g. "heart.fill", "square.dashed" */
  sf: string;
  /** Ionicons fallback name (Android / web / older iOS). */
  ionicon: IonName;
  size?: number;
  color?: string;
  weight?: SymbolWeight;
  /** SF Symbol rendering mode. `hierarchical` is the iOS default for chrome icons. */
  type?: 'monochrome' | 'hierarchical' | 'palette' | 'multicolor';
}

export function Symbol({
  sf,
  ionicon,
  size = 24,
  color,
  weight = 'regular',
  type = 'hierarchical',
}: SymbolProps) {
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={sf as any}
        size={size}
        tintColor={color}
        weight={weight}
        type={type}
        resizeMode="scaleAspectFit"
        fallback={<Ionicons name={ionicon} size={size} color={color} />}
      />
    );
  }
  return <Ionicons name={ionicon} size={size} color={color} />;
}

export default Symbol;
