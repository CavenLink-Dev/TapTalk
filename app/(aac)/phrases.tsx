import EmptyState from '@/components/EmptyState';
import IOSSearchBar from '@/components/IOSSearchBar';
import SheetGrabber from '@/components/SheetGrabber';
import { CardRowSkeleton } from '@/components/SkeletonLoader';
import { NDIS_DEFAULT_PHRASES } from '@/constants/data';
import { Fonts, FontSize, MaxFontScale, MIN_TOUCH_TARGET, Radius, Shadow, Spacing } from '@/constants/theme';
import { usePressableScale } from '@/hooks/usePressableScale';
import { useMinimumVisible } from '@/hooks/useMinimumVisible';
import { confirmDestructive, showActionSheet } from '@/lib/actionSheet';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';
import { Phrase } from '@/types/database';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    Clipboard,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

function useFilterCats() {
  const { colors } = useTheme();
  return useMemo(() => [
    { key: 'all',       label: 'All',       color: colors.primary },
    { key: 'ndis',      label: 'NDIS',      color: colors.categoryNDIS },
    { key: 'medical',   label: 'Medical',   color: colors.categoryMedical },
    { key: 'emergency', label: 'Emergency', color: colors.categoryEmergency },
    { key: 'social',    label: 'Social',    color: colors.categorySocial },
    { key: 'custom',    label: 'Custom',    color: colors.categoryCustom },
  ], [colors]);
}

function useCatColor() {
  const { colors } = useTheme();
  return useMemo((): Record<string, string> => ({
    ndis:      colors.categoryNDIS,
    medical:   colors.categoryMedical,
    emergency: colors.categoryEmergency,
    social:    colors.categorySocial,
    custom:    colors.categoryCustom,
  }), [colors]);
}

const CAT_PASTEL: Record<string, string> = {
  ndis:      'rgba(27,142,248,0.10)',
  medical:   'rgba(0,188,212,0.10)',
  emergency: 'rgba(255,23,68,0.10)',
  social:    'rgba(255,152,0,0.10)',
  custom:    'rgba(158,158,158,0.10)',
};

export default function PhrasesScreen() {
  const styles = useStyles();
  const FILTER_CATS = useFilterCats();
  const CAT_COLOR = useCatColor();

  const { colors } = useTheme();
  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    largeTitle: { color: colors.text },
    addBtn: { backgroundColor: colors.primary },
    addBtnText: { color: colors.white },
    searchWrap: { backgroundColor: colors.surface },
    searchInput: { color: colors.text },
    filterChip: { borderColor: colors.border, backgroundColor: colors.surface },
    filterText: { color: colors.textSecondary },
    filterTextActive: { color: colors.white },
    seedBtn: { backgroundColor: colors.primaryLight },
    seedText: { color: colors.primary },
    phraseCard: { borderRadius: Radius.card, backgroundColor: colors.surface },
    phraseText: { color: colors.text },
    emptyText: { color: colors.textMuted },
    modal: { backgroundColor: colors.background },
    modalCancelText: { color: colors.textSecondary },
    modalTitle: { color: colors.text },
    modalSaveText: { color: colors.primary },
    modalInput: { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface },
    modalLabel: { color: colors.textSecondary },
  }), [colors]);

  const session = useAppStore((s) => s.session);
  const speak   = useAppStore((s) => s.speak);
  const append  = useAppStore((s) => s.append);

  const [phrases, setPhrases]       = useState<Phrase[]>([]);
  const [loading, setLoading]       = useState(true);
  const [filter, setFilter]         = useState('all');
  const [search, setSearch]         = useState('');
  const [newText, setNewText]       = useState('');
  const [newCat, setNewCat]         = useState('custom');
  const [adding, setAdding]         = useState(false);
  const [showAdd, setShowAdd]       = useState(false);
  const showLoading = useMinimumVisible({
    isLoading: loading,
    preset: "fetch",
    reduceMotionMinDurationMs: 0,
  });

  const loadPhrases = useCallback(async () => {
    if (!session?.user.id) return;
    const { data, error } = await supabase.from('phrases').select('*')
      .eq('user_id', session.user.id)
      .order('is_favourite', { ascending: false })
      .order('use_count', { ascending: false });
    if (error) {
      toast.error('Could not load phrases', { description: error.message });
    } else if (data) {
      setPhrases(data as Phrase[]);
    }
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => { loadPhrases(); }, [loadPhrases]);

  const seedDefaults = async () => {
    if (!session?.user.id) return;
    const rows = NDIS_DEFAULT_PHRASES.map((p) => ({
      user_id: session.user.id, text: p.text,
      category: p.category, is_favourite: false, use_count: 0,
    }));
    await supabase.from('phrases').upsert(rows, { onConflict: 'user_id,text' });
    loadPhrases();
  };

  const addPhrase = async () => {
    if (!newText.trim() || !session?.user.id) return;
    setAdding(true);
    const { error } = await supabase.from('phrases').insert({
      user_id: session.user.id, text: newText.trim(),
      category: newCat, is_favourite: false, use_count: 0,
    });
    if (error) {
      toast.error('Could not add phrase', { description: error.message });
      setAdding(false);
      return;
    }
    setNewText(''); setShowAdd(false);
    await loadPhrases();
    setAdding(false);
  };

  const toggleFav = async (phrase: Phrase) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await supabase.from('phrases').update({ is_favourite: !phrase.is_favourite }).eq('id', phrase.id);
    setPhrases((ps) => ps.map((p) => p.id === phrase.id ? { ...p, is_favourite: !p.is_favourite } : p));
  };

  const onPress = async (phrase: Phrase) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    append(phrase.text); speak(phrase.text);
    await supabase.from('phrases').update({ use_count: (phrase.use_count ?? 0) + 1 }).eq('id', phrase.id);
    setPhrases((ps) => ps.map((p) => p.id === phrase.id ? { ...p, use_count: (p.use_count ?? 0) + 1 } : p));
  };

  const deletePhrase = (id: string) => confirmDestructive({
    title: 'Delete phrase',
    message: 'This cannot be undone.',
    destructiveLabel: 'Delete',
    onConfirm: async () => {
      await supabase.from('phrases').delete().eq('id', id);
      setPhrases((ps) => ps.filter((p) => p.id !== id));
    },
  });

  const filtered = phrases.filter((p) => {
    const matchCat    = filter === 'all' || p.category === filter;
    const matchSearch = !search || p.text.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <SafeAreaView style={[styles.container, themed.container]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.largeTitle, themed.largeTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Phrases</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <TouchableOpacity style={[styles.addBtn, themed.addBtn]}
            onPress={() => setShowAdd(true)}
            accessibilityRole="button" accessibilityLabel="Add phrase">
            <Ionicons name="add" size={20} color={colors.white} />
            <Text style={[styles.addBtnText, themed.addBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={{ paddingHorizontal: Spacing.md, marginTop: Spacing.sm, marginBottom: 8 }}>
        <IOSSearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search phrases"
          accessibilityLabel="Search phrases"
        />
      </View>

      {/* Category Filter — elevated above list so it never gets covered */}
      <View style={styles.filterBarWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.filterBar} contentContainerStyle={styles.filterList}>
          {FILTER_CATS.map((cat) => (
            <TouchableOpacity key={cat.key}
              style={[styles.filterChip, themed.filterChip, filter === cat.key && { backgroundColor: cat.color, borderColor: cat.color }]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setFilter(cat.key); }}
              accessibilityRole="tab" accessibilityState={{ selected: filter === cat.key }}>
              <Text style={[styles.filterText, themed.filterText, filter === cat.key && themed.filterTextActive]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Seed button */}
      {phrases.length === 0 && !loading && (
        <TouchableOpacity style={[styles.seedBtn, themed.seedBtn]} onPress={seedDefaults}>
          <Ionicons name="download" size={18} color={colors.primary} />
          <Text style={[styles.seedText, themed.seedText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Load NDIS starter phrases</Text>
        </TouchableOpacity>
      )}

      {/* List */}
      {showLoading
        ? (
          <View style={{ padding: 16, gap: 14 }}>
            {[0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)}
          </View>
        )
        : (
          <FlatList data={filtered} keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={loadPhrases} tintColor="transparent" />
            }
            renderItem={({ item }) => (
              <PhraseRow
                item={item}
                catColor={CAT_COLOR[item.category ?? ''] ?? CAT_COLOR.custom}
                onPress={() => onPress(item)}
                onSpeak={() => speak(item.text)}
                onToggleFav={() => toggleFav(item)}
                onDelete={() => deletePhrase(item.id)}
                onShare={async () => {
                  try {
                    Haptics.selectionAsync();
                    await Share.share({ message: item.text });
                  } catch {}
                }}
              />
            )}
            ListEmptyComponent={
              <EmptyState
                icon="text"
                title="No phrases yet"
                subtitle="Tap + to save a phrase"
              />
            }
          />
        )
      }

      {/* Add Phrase Modal - iOS sheet style */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAdd(false)} style={styles.modalCancel}>
              <Text style={[styles.modalCancelText, themed.modalCancelText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, themed.modalTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >New Phrase</Text>
            <TouchableOpacity onPress={addPhrase} style={styles.modalSave} disabled={adding}>
              {adding
                ? <ActivityIndicator size="small" color={colors.primary} />
                : <Text style={[styles.modalSaveText, themed.modalSaveText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Save</Text>
              }
            </TouchableOpacity>
          </View>
          <TextInput style={[styles.modalInput, themed.modalInput]}
            value={newText} onChangeText={setNewText}
            placeholder="Type your phrase…" placeholderTextColor={colors.textMuted}
            multiline autoFocus accessibilityLabel="New phrase text" />
          <Text style={[styles.modalLabel, themed.modalLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}>
            {FILTER_CATS.filter((c) => c.key !== 'all').map((cat) => (
              <TouchableOpacity key={cat.key}
                style={[styles.filterChip, themed.filterChip, newCat === cat.key && { backgroundColor: cat.color, borderColor: cat.color }]}
                onPress={() => setNewCat(cat.key)}>
                <Text style={[styles.filterText, themed.filterText, newCat === cat.key && themed.filterTextActive]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// ─── iOS-style swipeable phrase row ────────────────────────────
function PhraseRow({
  item, catColor, onPress, onSpeak, onToggleFav, onDelete, onShare,
}: {
  item: Phrase;
  catColor: string;
  onPress: () => void;
  onSpeak: () => void;
  onToggleFav: () => void;
  onDelete: () => void;
  onShare: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const swipeRef = useRef<Swipeable>(null);
  const press = usePressableScale({ pressedScale: 0.98 });

  // Swipe-left reveals right actions: delete
  const renderRightActions = (_prog: Animated.AnimatedInterpolation<number>, drag: Animated.AnimatedInterpolation<number>) => {
    const translateX = drag.interpolate({ inputRange: [-80, 0], outputRange: [0, 80], extrapolate: 'clamp' });
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeDelete, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={styles.swipeBtn}
          onPress={() => { swipeRef.current?.close(); onDelete(); }}
          accessibilityRole="button"
          accessibilityLabel="Delete phrase"
        >
          <Ionicons name="trash" size={22} color={colors.white} />
          <Text style={styles.swipeLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Swipe-right reveals left actions: favourite/unfavourite
  const renderLeftActions = (_prog: Animated.AnimatedInterpolation<number>, drag: Animated.AnimatedInterpolation<number>) => {
    const translateX = drag.interpolate({ inputRange: [0, 80], outputRange: [-80, 0], extrapolate: 'clamp' });
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeFav, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={styles.swipeBtn}
          onPress={() => { swipeRef.current?.close(); onToggleFav(); }}
          accessibilityRole="button"
          accessibilityLabel={item.is_favourite ? 'Remove favourite' : 'Add favourite'}
        >
          <Ionicons name={item.is_favourite ? 'star' : 'star-outline'} size={22} color={colors.white} />
          <Text style={styles.swipeLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{item.is_favourite ? 'Unfav' : 'Fav'}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const openPhraseActions = () => {
    showActionSheet({
      title: item.text,
      options: [
        { label: 'Speak', onPress: onSpeak },
        {
          label: 'Copy',
          onPress: () => {
            Clipboard.setString(item.text);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          },
        },
        { label: 'Share', onPress: onShare },
        { label: item.is_favourite ? 'Remove Favourite' : 'Add Favourite', onPress: onToggleFav },
        { label: 'Delete', style: 'destructive', onPress: onDelete },
        { label: 'Cancel', style: 'cancel' },
      ],
    });
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      renderLeftActions={renderLeftActions}
      overshootRight={false}
      overshootLeft={false}
      friction={2}
    >
      <Animated.View style={{ transform: press.transform }}>
        <TouchableOpacity
          style={[styles.phraseCard, { backgroundColor: CAT_PASTEL[item.category ?? 'custom'] ?? 'rgba(27,142,248,0.08)' }]}
          onPress={onPress}
          onLongPress={openPhraseActions}
          delayLongPress={320}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          activeOpacity={1}
          accessibilityRole="button"
          accessibilityLabel={item.text}
          accessibilityHint="Tap to speak, swipe right to favourite, swipe left to delete, hold for more options"
        >
          <View style={[styles.phraseStrip, { backgroundColor: catColor }]} />
          <View style={styles.phraseBody}>
            <Text style={[styles.phraseText, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{item.text}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.catBadge, { backgroundColor: catColor + '22' }]}>
                <Text style={[styles.catBadgeText, { color: catColor }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                  {(item.category ?? 'custom').charAt(0).toUpperCase() + (item.category ?? 'custom').slice(1)}
                </Text>
              </View>
              {item.is_favourite && (
                <Ionicons name="star" size={12} color="#FFD60A" />
              )}
            </View>
          </View>
          <View style={styles.phraseActions}>
            <TouchableOpacity
              onPress={onSpeak}
              style={styles.actionBtn}
              accessibilityRole="button"
              accessibilityLabel={`Speak: ${item.text}`}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons name="volume-high" size={22} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Swipeable>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.sm,
  },
  largeTitle: { fontSize: FontSize.display, fontFamily: Fonts.bold },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, height: 36, ...Shadow.sm,
  },
  addBtnText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.md, marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md, minHeight: 44, ...Shadow.sm,
  },
  searchIcon: { marginRight: Spacing.xs },
  searchInput: { flex: 1, fontSize: FontSize.md, fontFamily: Fonts.regular },
  filterBarWrap: {
    zIndex: 10,
    backgroundColor: colors.background,
    // Hairline shadow so it visually floats above list cards
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator ?? 'rgba(120,120,128,0.2)',
    marginBottom: 4,
  },
  filterBar:   { maxHeight: 46 },
  filterList:  { paddingHorizontal: Spacing.md, alignItems: 'center', gap: Spacing.sm },
  filterChip: {
    borderRadius: Radius.full, borderWidth: 1.5,
    paddingHorizontal: Spacing.md, height: 34,
    justifyContent: 'center',
  },
  filterText:       { fontSize: FontSize.sm, fontFamily: Fonts.semibold },
  seedBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    borderRadius: Radius.card,
    marginHorizontal: Spacing.md, marginVertical: Spacing.md,
    padding: Spacing.md, justifyContent: 'center', minHeight: MIN_TOUCH_TARGET,
  },
  seedText:    { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  list:        { padding: Spacing.md, gap: Spacing.sm },
  phraseCard: {
    borderRadius: Radius.lg,
    flexDirection: 'row', alignItems: 'center',
    overflow: 'hidden', minHeight: MIN_TOUCH_TARGET + 8, ...Shadow.sm,
  },
  phraseStrip:   { width: 5, alignSelf: 'stretch' },
  phraseBody:    { flex: 1, padding: Spacing.md, paddingRight: Spacing.xs },
  phraseText:    { fontSize: FontSize.md, fontFamily: Fonts.semibold, marginBottom: 4 },
  catBadge:      { alignSelf: 'flex-start', borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  catBadgeText:  { fontSize: FontSize.xs, fontFamily: Fonts.bold },
  phraseActions: { flexDirection: 'row', paddingRight: Spacing.xs },
  actionBtn:     { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, justifyContent: 'center', alignItems: 'center' },
  emptyText:     { textAlign: 'center', marginTop: 60, fontSize: FontSize.md, fontFamily: Fonts.regular },
  // ── Swipe actions ───────────────────────────────────────────
  swipeAction: {
    justifyContent: 'center', alignItems: 'center',
    width: 80, borderRadius: Radius.lg, marginVertical: 0,
  },
  swipeDelete: { backgroundColor: colors.danger },
  swipeFav:    { backgroundColor: '#FFD60A' },
  swipeBtn:    { flex: 1, justifyContent: 'center', alignItems: 'center', width: 80, gap: 4 },
  swipeLabel:  { color: colors.white, fontSize: FontSize.xs, fontFamily: Fonts.bold },
  // Modal
  modal: { flex: 1, padding: Spacing.md },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingBottom: Spacing.md,
  },
  modalCancel:     { minWidth: 60, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
  modalCancelText: { fontSize: FontSize.md, fontFamily: Fonts.regular },
  modalTitle:      { fontSize: FontSize.lg, fontFamily: Fonts.semibold },
  modalSave:       { minWidth: 60, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  modalSaveText:   { fontSize: FontSize.md, fontFamily: Fonts.semibold },
  modalInput: {
    borderWidth: 1.5, borderRadius: Radius.card,
    padding: Spacing.md, fontSize: FontSize.lg, fontFamily: Fonts.regular,
    minHeight: 100, textAlignVertical: 'top',
    marginBottom: Spacing.md,
  },
  modalLabel: {
    fontSize: FontSize.sm, fontFamily: Fonts.semibold,
    marginBottom: Spacing.xs, paddingLeft: 4, letterSpacing: 0.5,
  },
}), [colors]);
}
