/**
 * components/WordmarkGradient.tsx
 *
 * TapTalk wordmark with a true horizontal gradient on "Talk" via SVG.
 * Matches the 90° gradient from deliverables/00-logo.html:
 *   #0A84FF → #3575FF → #5A6EFF → #8F58F4 → #BF5AF2 → #E8447A → #FF375F
 *
 * Props:
 *   fontSize — controls overall size (default: WordmarkSpec.fontSize = 56)
 *   flat     — if true, uses flat per-letter Rainbow colors instead of gradient
 *
 * Note: The deliverable spec says "use flat per-letter colours in React Native"
 * because iOS doesn't support background-clip on Text. We achieve the gradient
 * via react-native-svg <Text> with a <LinearGradient> fill, which works.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Fonts } from '@/constants/theme';
import { Rainbow, WordmarkSpec } from '@/constants/designBridge';

interface WordmarkGradientProps {
  /** Font size in pt. Default: WordmarkSpec.fontSize (56). */
  fontSize?: number;
  /** If true, renders flat per-letter colors instead of a gradient. */
  flat?: boolean;
  /** Override letter-spacing. Default: auto-scaled from WordmarkSpec. */
  letterSpacing?: number;
}

// Gradient stops from 00-logo.html — 90° horizontal across "Talk"
const TALK_GRADIENT_STOPS = [
  { offset: '0%',   color: '#0A84FF' },
  { offset: '14%',  color: '#3575FF' },
  { offset: '38%',  color: '#5A6EFF' },
  { offset: '58%',  color: '#8F58F4' },
  { offset: '74%',  color: '#BF5AF2' },
  { offset: '88%',  color: '#E8447A' },
  { offset: '100%', color: '#FF375F' },
] as const;

export default function WordmarkGradient({
  fontSize = WordmarkSpec.fontSize,
  flat = false,
  letterSpacing,
}: WordmarkGradientProps) {
  const scale = fontSize / WordmarkSpec.fontSize;
  const ls = letterSpacing ?? WordmarkSpec.letterSpacing * scale;

  if (flat) {
    return <FlatWordmark fontSize={fontSize} letterSpacing={ls} />;
  }

  // SVG dimensions — "TapTalk" at this font size
  // Approximate: each character ≈ 0.58× fontSize width for Black weight
  const charW = fontSize * 0.58;
  const tapWidth = charW * 3; // "Tap"
  const talkWidth = charW * 4; // "Talk"
  const totalWidth = tapWidth + talkWidth + Math.abs(ls) * 6;
  const svgHeight = fontSize * 1.2;

  return (
    <View style={{ height: svgHeight, width: totalWidth }} accessibilityLabel="TapTalk" accessibilityRole="image">
      <Svg width={totalWidth} height={svgHeight} viewBox={`0 0 ${totalWidth} ${svgHeight}`}>
        <Defs>
          <LinearGradient id="talkGrad" x1="0" y1="0" x2="1" y2="0">
            {TALK_GRADIENT_STOPS.map((s, i) => (
              <Stop key={i} offset={s.offset} stopColor={s.color} />
            ))}
          </LinearGradient>
        </Defs>

        {/* "Tap" — solid white */}
        <SvgText
          x={0}
          y={fontSize}
          fill="#FFFFFF"
          fontFamily={Fonts.black}
          fontWeight="900"
          fontSize={fontSize}
          letterSpacing={ls}
        >
          Tap
        </SvgText>

        {/* "Talk" — gradient fill */}
        <SvgText
          x={tapWidth + ls * 3}
          y={fontSize}
          fill="url(#talkGrad)"
          fontFamily={Fonts.black}
          fontWeight="900"
          fontSize={fontSize}
          letterSpacing={ls}
        >
          Talk
        </SvgText>
      </Svg>
    </View>
  );
}

/** Flat per-letter color fallback (matches existing LoadingScreen approach). */
function FlatWordmark({ fontSize, letterSpacing }: { fontSize: number; letterSpacing: number }) {
  const baseStyle = {
    fontFamily: Fonts.black,
    fontSize,
    letterSpacing,
    lineHeight: fontSize * 1.14,
  };

  return (
    <View style={s.row} accessibilityLabel="TapTalk" accessibilityRole="image">
      <Text style={[baseStyle, { color: '#FFFFFF' }]} allowFontScaling={false}>
        Tap
      </Text>
      <Text style={[baseStyle, { color: Rainbow.T }]} allowFontScaling={false}>
        T
      </Text>
      <Text style={[baseStyle, { color: Rainbow.a }]} allowFontScaling={false}>
        a
      </Text>
      <Text style={[baseStyle, { color: Rainbow.l }]} allowFontScaling={false}>
        l
      </Text>
      <Text style={[baseStyle, { color: Rainbow.k }]} allowFontScaling={false}>
        k
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
});
