/**
 * components/SymbolImage.tsx
 *
 * Universal symbol display component. Uses optimised Mulberry WebP/PNG assets
 * from Supabase Storage via expo-image, falling back to a labelled colour tile
 * when no image is available — so users always see text, never a broken box.
 *
 * Resolution order:
 *   1. Supabase symbols table (custom / uploaded symbols)
 *   2. Mulberry catalogue (2 949 pictograms, alias-expanded)
 *   3. Mulberry fuzzy prefix search
 *   4. Labelled tile with category colour + word (always visible)
 *
 * expo-image handles memory/disk caching so frequently used AAC symbols
 * remain fast after first load.
 */

import { getSymbolAssetForWord } from '@/lib/symbols';
import { FontSize, Fonts } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface Props {
  /** The word/label to find a symbol for */
  word: string;
  /** Ionicon name shown only when explicitly provided AND no image matches */
  fallbackIcon?: IoniconName;
  /** Color for the fallback icon */
  fallbackColor?: string;
  /**
   * Background colour for the text-label fallback tile.
   * When omitted a neutral warm-grey is used.
   */
  fallbackTint?: string;
  /** Display size in px (square) */
  size?: number;
  /** Extra container style */
  style?: StyleProp<ViewStyle>;
}

export default function SymbolImage({
  word,
  fallbackIcon,
  fallbackColor,
  fallbackTint,
  size = 72,
  style,
}: Props) {
  const lookupWord = useMemo(() => word.trim(), [word]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setImageFailed(false);
    setImageUrl(null);

    if (!lookupWord) return () => { mounted = false; };

    getSymbolAssetForWord(lookupWord).then((asset) => {
      if (mounted) setImageUrl(asset?.imageUrl ?? null);
    });

    return () => { mounted = false; };
  }, [lookupWord]);

  // ── 1. Has a Mulberry / custom image -> show it ──────────
  if (imageUrl && !imageFailed) {
    return (
      <View
        style={[{ width: size, height: size }, style]}
        accessible
        accessibilityLabel={word}
      >
        <ExpoImage
          source={{ uri: imageUrl }}
          style={{ width: size, height: size }}
          contentFit="contain"
          cachePolicy="disk"
          transition={120}
          accessibilityLabel={word}
          onError={() => setImageFailed(true)}
        />
      </View>
    );
  }

  // ── 2. Caller passed a specific icon -> honour it ────────
  if (fallbackIcon) {
    return (
      <View style={[styles.fallback, { width: size, height: size }, style]}>
        <Ionicons
          name={fallbackIcon}
          size={Math.round(size * 0.62)}
          color={fallbackColor ?? 'rgba(60,60,67,0.55)'}
        />
      </View>
    );
  }

  // ── 3. No image, no explicit icon -> labelled text tile ──
  // The tile is always visible so the user is never left staring
  // at a blank or broken cross. Background uses fallbackTint or a
  // warm neutral so it still reads as a card in the grid.
  const bg = fallbackTint ?? '#E8E3DD';
  // Abbreviate long labels so they fit comfortably in the tile.
  const displayText = lookupWord.length > 10
    ? lookupWord.slice(0, 9).trim() + '…'
    : lookupWord;

  const fontSize =
    size < 56 ? FontSize.caption1
    : size < 72 ? FontSize.footnote
    : FontSize.subheadline;

  return (
    <View
      style={[
        styles.textTile,
        { width: size, height: size, backgroundColor: bg, borderRadius: size * 0.18 },
        style,
      ]}
      accessible
      accessibilityLabel={word}
    >
      <Text
        style={[styles.textLabel, { fontSize, color: '#2C2C2E' }]}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {displayText}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  textLabel: {
    fontFamily: Fonts.semibold,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
});
