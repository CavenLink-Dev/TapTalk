/**
 * components/FloatingAddButton.tsx
 *
 * Draggable floating "+" FAB.
 * - Press and hold (280ms) activates drag
 * - On release: snaps magnetically to LEFT or RIGHT half of screen
 * - Vertical position clamped to middle–bottom zone (no top 40%)
 * - Position persisted across sessions
 * - Tap → mini action sheet: Add Symbol | Add Folder
 * - Pulsing glow when idle
 *
 * Animation driver notes:
 *   pan (position) → useNativeDriver: false  (PanResponder is always JS-side)
 *   dragScale       → useNativeDriver: true   (pure transform, no layout)
 *   These are in SEPARATE Animated.Views so there is no driver conflict.
 */

import { Fonts, FontSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Dimensions,
  GestureResponderEvent,
  Modal,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Constants ────────────────────────────────────────────────────────────────

const FAB_SIZE = 64;
const FAB_MARGIN = 18;
const LONG_PRESS_DELAY = 280;
const POSITION_KEY = "vocalink.fab.position.v2";

type DockedSide = "left" | "right";

interface SavedPosition {
  side: DockedSide;
  y: number;
}

interface Props {
  onAddSymbol: () => void;
  onAddFolder?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FloatingAddButton({ onAddSymbol, onAddFolder }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: SW, height: SH } = Dimensions.get("window");

  // ── Layout bounds ─────────────────────────────────────────────────────────
  const minY = useMemo(() => SH * 0.40, [SH]);
  const maxY = useMemo(
    () => SH - FAB_SIZE - insets.bottom - 80,
    [SH, insets.bottom],
  );
  const dockedX = useCallback(
    (side: DockedSide) =>
      side === "right" ? SW - FAB_SIZE - FAB_MARGIN : FAB_MARGIN,
    [SW],
  );

  // ── State ─────────────────────────────────────────────────────────────────
  const [side, setSide] = useState<DockedSide>("right");
  const [menuVisible, setMenuVisible] = useState(false);

  // ── Animated values ───────────────────────────────────────────────────────
  // pan: MUST be JS-driven (PanResponder lives on JS thread)
  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;

  // dragScale: native driver is fine — it lives in its own Animated.View
  const dragScale = useRef(new Animated.Value(1)).current;

  // Glow: also native driver safe in its own view
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowScale   = useRef(new Animated.Value(1)).current;

  // posRef: the DOCKED position (updated only after a snap finishes)
  const posRef = useRef({ x: 0, y: 0 });
  // startRef: position at the moment the finger started the current gesture
  const startRef = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Refs for stale-closure-safe access inside the PanResponder (created once)
  const snapToSideRef = useRef<((targetSide: DockedSide, rawY: number) => void) | null>(null);
  const sideRef = useRef<DockedSide>("right");

  // ── Restore persisted position ────────────────────────────────────────────
  useEffect(() => {
    const defaultX = dockedX("right");
    const defaultY = maxY;
    panX.setValue(defaultX);
    panY.setValue(defaultY);
    posRef.current  = { x: defaultX, y: defaultY };
    startRef.current = { x: defaultX, y: defaultY };

    AsyncStorage.getItem(POSITION_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved: SavedPosition = JSON.parse(raw);
        const cy = Math.min(Math.max(saved.y, minY), maxY);
        const cx = dockedX(saved.side);
        panX.setValue(cx);
        panY.setValue(cy);
        posRef.current  = { x: cx, y: cy };
        startRef.current = { x: cx, y: cy };
        setSide(saved.side);
      })
      .catch(() => undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePosition = useCallback(
    (s: DockedSide, y: number) => {
      AsyncStorage.setItem(POSITION_KEY, JSON.stringify({ side: s, y })).catch(() => undefined);
    },
    [],
  );

  // ── Idle glow pulse ───────────────────────────────────────────────────────
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(glowOpacity, { toValue: 0.5,  duration: 1300, useNativeDriver: true }),
          Animated.timing(glowScale,   { toValue: 1.32, duration: 1300, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(glowOpacity, { toValue: 0,   duration: 1300, useNativeDriver: true }),
          Animated.timing(glowScale,   { toValue: 1,   duration: 1300, useNativeDriver: true }),
        ]),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [glowOpacity, glowScale]);

  // ── Snap to docked position ───────────────────────────────────────────────
  const snapToSide = useCallback(
    (targetSide: DockedSide, rawY: number) => {
      const cy = Math.min(Math.max(rawY, minY), maxY);
      const cx = dockedX(targetSide);

      // JS-driven spring (useNativeDriver: false — these are layout values)
      Animated.parallel([
        Animated.spring(panX, {
          toValue: cx,
          useNativeDriver: false,
          tension: 200,
          friction: 16,
        }),
        Animated.spring(panY, {
          toValue: cy,
          useNativeDriver: false,
          tension: 200,
          friction: 16,
        }),
      ]).start();

      // Native-driver spring for scale — lives in separate Animated.View
      Animated.spring(dragScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 200,
        friction: 16,
      }).start();

      // Update the docked-position tracker so the next gesture starts correctly
      posRef.current  = { x: cx, y: cy };
      startRef.current = { x: cx, y: cy };
      setSide(targetSide);
      savePosition(targetSide, cy);
    },
    [dockedX, dragScale, maxY, minY, panX, panY, savePosition],
  );

  // Keep refs current so PanResponder (created once) always calls latest fns.
  useEffect(() => { snapToSideRef.current = snapToSide; }, [snapToSide]);
  useEffect(() => { sideRef.current = side; }, [side]);

  // ── PanResponder ──────────────────────────────────────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => dragging.current,

      onPanResponderGrant: () => {
        // Snapshot position at gesture start so we can compute absolute pos
        // from cumulative gs.dx/dy without drift
        startRef.current = { x: posRef.current.x, y: posRef.current.y };

        longPressTimer.current = setTimeout(() => {
          dragging.current = true;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          Animated.spring(dragScale, {
            toValue: 1.18,
            useNativeDriver: true,
            tension: 220,
            friction: 10,
          }).start();
        }, LONG_PRESS_DELAY);
      },

      onPanResponderMove: (_: GestureResponderEvent, gs) => {
        if (!dragging.current) return;
        // gs.dx/dy are cumulative from gesture start — add to the snapshot
        panX.setValue(startRef.current.x + gs.dx);
        panY.setValue(startRef.current.y + gs.dy);
      },

      onPanResponderRelease: (_: GestureResponderEvent, gs) => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }

        if (!dragging.current) {
          setMenuVisible(true);
          return;
        }

        const rawX = startRef.current.x + gs.dx;
        const rawY = startRef.current.y + gs.dy;

        dragging.current = false;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        const targetSide: DockedSide = rawX + FAB_SIZE / 2 < SW / 2 ? "left" : "right";
        snapToSideRef.current?.(targetSide, rawY);
      },

      onPanResponderTerminate: () => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        dragging.current = false;
        // Use refs — PanResponder is created once, so closures are stale
        snapToSideRef.current?.(sideRef.current, posRef.current.y);
      },
    }),
  ).current;

  // ── Menu handlers ─────────────────────────────────────────────────────────
  const handleAddSymbol = useCallback(() => {
    setMenuVisible(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Go directly to symbol picker in multi-select mode
    setTimeout(() => onAddSymbol(), 120);
  }, [onAddSymbol]);

  const handleAddFolder = useCallback(() => {
    setMenuVisible(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => onAddFolder?.(), 120);
  }, [onAddFolder]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/*
       * POSITION layer — JS-driven (useNativeDriver: false)
       * Only translateX / translateY live here.
       */}
      <Animated.View
        style={[
          s.positionLayer,
          { transform: [{ translateX: panX }, { translateY: panY }] },
        ]}
        {...panResponder.panHandlers}
      >
        {/*
         * SCALE layer — native-driven (useNativeDriver: true)
         * Completely separate node — no driver conflict with the outer view.
         */}
        <Animated.View
          style={{ transform: [{ scale: dragScale }] }}
        >
          {/* Glow ring — also native driver, safe here */}
          <Animated.View
            style={[
              s.glow,
              {
                backgroundColor: colors.primary + "55",
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              },
            ]}
            pointerEvents="none"
          />

          {/* FAB circle */}
          <View
            style={[
              s.fab,
              {
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
              },
            ]}
          >
            <Ionicons name="add" size={30} color="#fff" />
          </View>
        </Animated.View>
      </Animated.View>

      {/* ── Action menu ──────────────────────────────────────────────────── */}
      <Modal
        transparent
        visible={menuVisible}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={s.menuOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={[s.menuCard, { backgroundColor: colors.surface }]}>
            <Text style={[s.menuTitle, { color: colors.textMuted }]}>
              Add to board
            </Text>

            <TouchableOpacity
              style={[s.menuRow, { borderBottomColor: colors.separator }]}
              onPress={handleAddSymbol}
              activeOpacity={0.75}
            >
              <View style={[s.menuIcon, { backgroundColor: colors.primary + "18" }]}>
                <Ionicons name="images-outline" size={22} color={colors.primary} />
              </View>
              <View style={s.menuText}>
                <Text style={[s.menuRowTitle, { color: colors.text }]}>Add Symbol</Text>
                <Text style={[s.menuRowSub,   { color: colors.textMuted }]}>
                  Pick from 2,949 Mulberry symbols
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={s.menuRow}
              onPress={handleAddFolder}
              activeOpacity={0.75}
            >
              <View style={[s.menuIcon, { backgroundColor: "#FF9F0A18" }]}>
                <Ionicons name="folder-outline" size={22} color="#FF9F0A" />
              </View>
              <View style={s.menuText}>
                <Text style={[s.menuRowTitle, { color: colors.text }]}>Add Folder</Text>
                <Text style={[s.menuRowSub,   { color: colors.textMuted }]}>
                  Group symbols into a sub-board
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.menuCancel, { borderTopColor: colors.separator }]}
              onPress={() => setMenuVisible(false)}
            >
              <Text style={[s.menuCancelLabel, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  positionLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: FAB_SIZE,
    height: FAB_SIZE,
    zIndex: 500,
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    width: FAB_SIZE + 22,
    height: FAB_SIZE + 22,
    borderRadius: (FAB_SIZE + 22) / 2,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.38,
    shadowRadius: 14,
    elevation: 14,
  },

  // Menu
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  menuCard: {
    borderRadius: Radius.xl,
    overflow: "hidden",
    ...Platform.select({
      ios:     { shadowColor: "#000", shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.12, shadowRadius: 16 },
      android: { elevation: 20 },
    }),
  },
  menuTitle: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    textAlign: "center",
    paddingVertical: 14,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1 },
  menuRowTitle: { fontSize: FontSize.callout,  fontFamily: Fonts.semibold },
  menuRowSub:   { fontSize: FontSize.footnote, fontFamily: Fonts.regular, marginTop: 2 },
  menuCancel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    paddingVertical: 16,
  },
  menuCancelLabel: { fontSize: FontSize.callout, fontFamily: Fonts.medium },
});
