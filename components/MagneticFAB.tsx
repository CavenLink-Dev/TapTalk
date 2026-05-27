/**
 * components/MagneticFAB.tsx
 *
 * Generic press-and-hold draggable FAB that snaps to either side of the
 * screen, with a persistent position per `storageKey`. Tap fires `onPress`;
 * the long-press → drag affordance matches `FloatingAddButton` so users
 * see the same interaction model everywhere in the app.
 *
 * Driver-safety: position uses JS-driven animations (PanResponder runs on
 * the JS thread), while scale + glow run on the native driver in their
 * own nested Animated.View so the two never conflict.
 */

import { Radius } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  GestureResponderEvent,
  PanResponder,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FAB_SIZE = 56;
const FAB_MARGIN = 18;
const LONG_PRESS_DELAY = 280;

type DockedSide = "left" | "right";

interface SavedPosition {
  side: DockedSide;
  y: number;
}

interface Props {
  readonly onPress: () => void;
  readonly storageKey: string;
  readonly icon?: keyof typeof Ionicons.glyphMap;
  readonly accessibilityLabel?: string;
  readonly bottomOffset?: number;
  readonly tintColor?: string;
}

export default function MagneticFAB({
  onPress,
  storageKey,
  icon = "add",
  accessibilityLabel = "Add",
  bottomOffset = 80,
  tintColor,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: SW, height: SH } = Dimensions.get("window");
  const color = tintColor ?? colors.primary;

  const minY = useMemo(() => SH * 0.4, [SH]);
  const maxY = useMemo(
    () => SH - FAB_SIZE - insets.bottom - bottomOffset,
    [SH, insets.bottom, bottomOffset],
  );
  const dockedX = useCallback(
    (side: DockedSide) =>
      side === "right" ? SW - FAB_SIZE - FAB_MARGIN : FAB_MARGIN,
    [SW],
  );

  const [side, setSide] = useState<DockedSide>("right");

  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const dragScale = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(1)).current;

  const posRef = useRef({ x: 0, y: 0 });
  const startRef = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapRef = useRef<((s: DockedSide, y: number) => void) | null>(null);
  const sideRef = useRef<DockedSide>("right");

  // Restore persisted position
  useEffect(() => {
    const defaultX = dockedX("right");
    const defaultY = maxY;
    panX.setValue(defaultX);
    panY.setValue(defaultY);
    posRef.current = { x: defaultX, y: defaultY };
    startRef.current = { x: defaultX, y: defaultY };

    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!raw) return;
        const saved: SavedPosition = JSON.parse(raw);
        const cy = Math.min(Math.max(saved.y, minY), maxY);
        const cx = dockedX(saved.side);
        panX.setValue(cx);
        panY.setValue(cy);
        posRef.current = { x: cx, y: cy };
        startRef.current = { x: cx, y: cy };
        setSide(saved.side);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePosition = useCallback(
    (s: DockedSide, y: number) => {
      AsyncStorage.setItem(storageKey, JSON.stringify({ side: s, y })).catch(
        () => undefined,
      );
    },
    [storageKey],
  );

  // Idle glow pulse
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(glowOpacity, {
            toValue: 0.42,
            duration: 1300,
            useNativeDriver: true,
          }),
          Animated.timing(glowScale, {
            toValue: 1.28,
            duration: 1300,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(glowOpacity, {
            toValue: 0,
            duration: 1300,
            useNativeDriver: true,
          }),
          Animated.timing(glowScale, {
            toValue: 1,
            duration: 1300,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [glowOpacity, glowScale]);

  const snapToSide = useCallback(
    (targetSide: DockedSide, rawY: number) => {
      const cy = Math.min(Math.max(rawY, minY), maxY);
      const cx = dockedX(targetSide);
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
      Animated.spring(dragScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 200,
        friction: 16,
      }).start();
      posRef.current = { x: cx, y: cy };
      startRef.current = { x: cx, y: cy };
      setSide(targetSide);
      savePosition(targetSide, cy);
    },
    [dockedX, dragScale, maxY, minY, panX, panY, savePosition],
  );

  useEffect(() => {
    snapRef.current = snapToSide;
  }, [snapToSide]);
  useEffect(() => {
    sideRef.current = side;
  }, [side]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => dragging.current,

      onPanResponderGrant: () => {
        startRef.current = { x: posRef.current.x, y: posRef.current.y };
        longPressTimer.current = setTimeout(() => {
          dragging.current = true;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          Animated.spring(dragScale, {
            toValue: 1.16,
            useNativeDriver: true,
            tension: 220,
            friction: 10,
          }).start();
        }, LONG_PRESS_DELAY);
      },

      onPanResponderMove: (_e: GestureResponderEvent, gs) => {
        if (!dragging.current) return;
        panX.setValue(startRef.current.x + gs.dx);
        panY.setValue(startRef.current.y + gs.dy);
      },

      onPanResponderRelease: (_e: GestureResponderEvent, gs) => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        if (!dragging.current) {
          // Treat as a tap
          Haptics.selectionAsync();
          onPress();
          return;
        }
        const rawX = startRef.current.x + gs.dx;
        const rawY = startRef.current.y + gs.dy;
        dragging.current = false;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const targetSide: DockedSide =
          rawX + FAB_SIZE / 2 < SW / 2 ? "left" : "right";
        snapRef.current?.(targetSide, rawY);
      },

      onPanResponderTerminate: () => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        dragging.current = false;
        snapRef.current?.(sideRef.current, posRef.current.y);
      },
    }),
  ).current;

  return (
    <Animated.View
      style={[
        s.positionLayer,
        { transform: [{ translateX: panX }, { translateY: panY }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Tap to use, press and hold to drag and dock to either side."
      {...panResponder.panHandlers}
    >
      <Animated.View style={{ transform: [{ scale: dragScale }] }}>
        <Animated.View
          style={[
            s.glow,
            {
              backgroundColor: color + "55",
              opacity: glowOpacity,
              transform: [{ scale: glowScale }],
            },
          ]}
          pointerEvents="none"
        />
        <View
          style={[
            s.fab,
            { backgroundColor: color, shadowColor: color },
          ]}
        >
          <Ionicons name={icon} size={26} color="#fff" />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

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
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 12,
    elevation: 12,
  },
});
