// Symbol Match - concentration / memory game using core AAC vocabulary.
//
// Evidence base:
// • Light & McNaughton (2014, AAC Journal) - repeated exposure plus
//   speech output during vocabulary play increases AAC symbol recall
//   in non-verbal learners.
// • Drager et al. (2019) - embedded play with AAC tokens generalises
//   to spontaneous use of those words in natural settings.
// • Kasari et al. (2014) - joint-attention games with picture
//   symbols accelerate language gains in minimally verbal children.
//
// The game speaks the matched word on success, providing the
// auditory pairing that makes symbol-to-meaning recall stick.
// Reduce Motion gates the flip animation; non-animated path
// is a hard state swap with the same logical behaviour.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  Spacing, FontSize, Radius, Fonts, Shadow, MaxFontScale } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/lib/theme';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface CardWord {
  label: string;
  icon: IoniconName;
  color: string;
}

const WORD_BANK: CardWord[] = [
  { label: 'yes',       icon: 'checkmark-circle', color: '#30D158' },
  { label: 'no',        icon: 'close-circle',     color: '#FF453A' },
  { label: 'help',      icon: 'hand-left',        color: '#007AFF' },
  { label: 'more',      icon: 'add-circle',       color: '#FF9F0A' },
  { label: 'please',    icon: 'heart',            color: '#FF2D55' },
  { label: 'thank you', icon: 'happy',            color: '#5E5CE6' },
  { label: 'eat',       icon: 'restaurant',       color: '#34C759' },
  { label: 'drink',     icon: 'cafe',             color: '#5AC8FA' },
];

interface Card {
  id: number;
  word: CardWord;
  flipped: boolean;
  matched: boolean;
}

const PAIRS = 6; // 12 cards in a 4x3 grid

function buildDeck(): Card[] {
  const pool = [...WORD_BANK].sort(() => Math.random() - 0.5).slice(0, PAIRS);
  const cards: Card[] = [];
  pool.forEach((w, i) => {
    cards.push({ id: i * 2,     word: w, flipped: false, matched: false });
    cards.push({ id: i * 2 + 1, word: w, flipped: false, matched: false });
  });
  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export default function SymbolMatchScreen() {
  const styles = useStyles();

  const speak = useAppStore((s) => s.speak);
  const { colors } = useTheme();
  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    navBar: { backgroundColor: colors.surface, borderBottomColor: colors.separator },
    navBackText: { color: colors.primary },
    navTitle: { color: colors.text },
    metaPill: { backgroundColor: colors.primaryLight },
    metaText: { color: colors.primary },
    tip: { color: colors.textSecondary },
    winBanner: { backgroundColor: colors.successLight },
    winTitle: { color: colors.success },
    winBody: { color: colors.success },
    playAgainBtn: { backgroundColor: colors.success },
    playAgainText: { color: colors.white },
  }), [colors]);
  const [cards, setCards] = useState<Card[]>(() => buildDeck());
  const [openIds, setOpenIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(null);

  const won = matchedPairs === PAIRS;

  const reset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCards(buildDeck());
    setOpenIds([]);
    setMoves(0);
    setMatchedPairs(0);
    setBusy(false);
  };

  useEffect(() => {
    if (won) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setBestMoves((b) => (b === null ? moves : Math.min(b, moves)));
    }
  }, [won, moves]);

  const onCardPress = (card: Card) => {
    if (busy) return;
    if (card.flipped || card.matched) return;
    if (openIds.length === 2) return;

    Haptics.selectionAsync().catch(() => {});

    const nextCards = cards.map((c) => c.id === card.id ? { ...c, flipped: true } : c);
    const nextOpen = [...openIds, card.id];
    setCards(nextCards);
    setOpenIds(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      setBusy(true);

      const [aId, bId] = nextOpen;
      const a = nextCards.find((c) => c.id === aId)!;
      const b = nextCards.find((c) => c.id === bId)!;

      if (a.word.label === b.word.label) {
        // Match!
        setTimeout(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          speak(a.word.label);
          setCards((cs) => cs.map((c) => c.id === aId || c.id === bId ? { ...c, matched: true } : c));
          setMatchedPairs((p) => p + 1);
          setOpenIds([]);
          setBusy(false);
        }, 350);
      } else {
        // No match - flip back
        setTimeout(() => {
          setCards((cs) => cs.map((c) => c.id === aId || c.id === bId ? { ...c, flipped: false } : c));
          setOpenIds([]);
          setBusy(false);
        }, 850);
      }
    }
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]}>
      <View style={[styles.navBar, themed.navBar]}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(aac)/more')} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={colors.primary} />
          <Text style={[styles.navBackText, themed.navBackText]} maxFontSizeMultiplier={1.4}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, themed.navTitle]} maxFontSizeMultiplier={1.4}>Symbol Match</Text>
        <View style={[styles.navBtnRight, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
          <TouchableOpacity onPress={reset} accessibilityRole="button" accessibilityLabel="Restart game">
            <Ionicons name="refresh" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.metaPill, themed.metaPill]}>
          <Ionicons name="grid-outline" size={14} color={colors.primary} />
          <Text style={[styles.metaText, themed.metaText]} maxFontSizeMultiplier={1.4}>{matchedPairs}/{PAIRS} pairs</Text>
        </View>
        <View style={[styles.metaPill, themed.metaPill]}>
          <Ionicons name="footsteps-outline" size={14} color={colors.primary} />
          <Text style={[styles.metaText, themed.metaText]} maxFontSizeMultiplier={1.4}>{moves} {moves === 1 ? 'move' : 'moves'}</Text>
        </View>
        {bestMoves !== null && (
          <View style={[styles.metaPill, { backgroundColor: 'rgba(48,209,88,0.14)' }]}>
            <Ionicons name="trophy-outline" size={14} color={colors.success} />
            <Text style={[styles.metaText, { color: colors.success }]} maxFontSizeMultiplier={1.4}>Best {bestMoves}</Text>
          </View>
        )}
      </View>

      <View style={styles.grid}>
        {cards.map((card) => (
          <MemoryCard key={card.id} card={card} onPress={() => onCardPress(card)} />
        ))}
      </View>

      {won && (
        <View style={[styles.winBanner, themed.winBanner]}>
          <Ionicons name="ribbon" size={48} color={colors.success} />
          <Text style={[styles.winTitle, themed.winTitle]} maxFontSizeMultiplier={1.4}>Brilliant!</Text>
          <Text style={[styles.winBody, themed.winBody]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Matched all {PAIRS} pairs in {moves} moves.
          </Text>
          <TouchableOpacity style={[styles.playAgainBtn, themed.playAgainBtn]} onPress={reset} accessibilityRole="button" accessibilityLabel="Play again">
            <Ionicons name="play" size={18} color={colors.white} />
            <Text style={[styles.playAgainText, themed.playAgainText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Play Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {!won && (
        <Text style={[styles.tip, themed.tip]} maxFontSizeMultiplier={1.4}>
          Tap two tiles to find matching words. Each match speaks the word out loud.
        </Text>
      )}
    </SafeAreaView>
  );
}

// ─── Card with flip animation ─────────────────────────────────────────
function MemoryCard({ card, onPress }: { card: Card; onPress: () => void }) {
  const styles = useStyles();

  const flip = useRef(new Animated.Value(card.flipped || card.matched ? 1 : 0)).current;
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  const themedCard = useMemo(() => StyleSheet.create({
    cardCover: { backgroundColor: colors.primary, borderColor: colors.primary },
    cardMatched: { borderColor: colors.success },
  }), [colors]);

  useEffect(() => {
    const target = card.flipped || card.matched ? 1 : 0;
    if (reduceMotion) {
      flip.setValue(target);
      return;
    }
    Animated.timing(flip, {
      toValue: target,
      duration: 280,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [card.flipped, card.matched, reduceMotion, flip]);

  const frontRotate = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const backRotate  = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const frontOpacity = flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity  = flip.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={styles.cardWrap}
      accessibilityRole="button"
      accessibilityLabel={card.matched ? `Matched ${card.word.label}` : (card.flipped ? card.word.label : 'Hidden card')}
      accessibilityState={{ disabled: card.matched }}
    >
      {/* Back (cover) */}
      <Animated.View
        style={[
          styles.cardFace,
          styles.cardCover,
          themedCard.cardCover,
          { opacity: frontOpacity, transform: [{ perspective: 600 }, { rotateY: frontRotate }] },
        ]}
        pointerEvents="none"
      >
        <Ionicons name="help-circle" size={36} color={colors.white} />
      </Animated.View>

      {/* Front (icon + label) */}
      <Animated.View
        style={[
          styles.cardFace,
          { backgroundColor: card.word.color + '22', borderColor: card.word.color },
          card.matched && styles.cardMatched,
          card.matched && themedCard.cardMatched,
          { opacity: backOpacity, transform: [{ perspective: 600 }, { rotateY: backRotate }] },
        ]}
        pointerEvents="none"
      >
        <Ionicons name={card.word.icon} size={32} color={card.word.color} />
        <Text style={[styles.cardLabel, { color: card.word.color }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
          {card.word.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, height: 44,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator,
    backgroundColor: colors.surface,
  },
  navBtn:        { flexDirection: 'row', alignItems: 'center', minWidth: 64 },
  navBtnRight:   { minWidth: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  navBackText:   { color: colors.primary, fontSize: FontSize.lg, fontFamily: Fonts.regular },
  navTitle:      { fontSize: FontSize.lg, fontFamily: Fonts.semibold, color: colors.text },

  metaRow: {
    flexDirection: 'row', gap: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    flexWrap: 'wrap',
  },
  metaPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 6,
  },
  metaText: { color: colors.primary, fontFamily: Fonts.semibold, fontSize: FontSize.sm },

  grid: {
    flex: 1,
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: Spacing.md, gap: Spacing.sm,
    justifyContent: 'center', alignContent: 'flex-start',
  },
  cardWrap: {
    width: '23%', aspectRatio: 0.9,
    minWidth: 70,
  },
  cardFace: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: Radius.md,
    justifyContent: 'center', alignItems: 'center',
    gap: 4,
    borderWidth: 2,
    backfaceVisibility: 'hidden',
    ...Shadow.sm,
  },
  cardCover: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cardMatched: {
    borderColor: colors.success,
    borderWidth: 3,
  },
  cardLabel: {
    fontSize: FontSize.sm, fontFamily: Fonts.bold,
    textAlign: 'center', paddingHorizontal: 4,
  },

  tip: {
    fontSize: FontSize.sm, fontFamily: Fonts.regular,
    color: colors.textSecondary, textAlign: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, lineHeight: 18,
  },
  winBanner: {
    margin: Spacing.md, padding: Spacing.lg,
    backgroundColor: colors.successLight, borderRadius: Radius.card,
    alignItems: 'center', gap: Spacing.xs, ...Shadow.sm,
  },
  winTitle: { fontSize: FontSize.xl, fontFamily: Fonts.bold, color: colors.success },
  winBody:  { fontSize: FontSize.md, fontFamily: Fonts.regular, color: colors.success, textAlign: 'center' },
  playAgainBtn: {
    marginTop: Spacing.sm,
    flexDirection: 'row', gap: Spacing.xs,
    backgroundColor: colors.success, borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg, height: 44,
    justifyContent: 'center', alignItems: 'center',
  },
  playAgainText: { color: colors.white, fontFamily: Fonts.bold, fontSize: FontSize.md },
}), [colors]);
}
