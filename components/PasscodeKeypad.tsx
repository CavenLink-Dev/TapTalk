/**
 * components/PasscodeKeypad.tsx — iPhone lock-screen style number pad.
 *
 * Layout: 1 2 3 / 4 5 6 / 7 8 9 / (empty) 0 ⌫
 * No system keyboard is ever shown; everything goes through these buttons.
 *
 * Haptics:
 *   • Light impact on every digit press.
 *   • Selection feedback on backspace.
 *
 * Each cell is a round 72pt touch target — well above the 44pt minimum.
 */
import { Fonts, FontSize, MaxFontScale } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const KEY_SIZE = 72;
const KEY_GAP = 18;

interface PasscodeKeypadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  /** Disable input — used during lockout countdown. */
  disabled?: boolean;
  /** Custom bottom-left slot (e.g. Cancel button on set screens). */
  leftSlot?: React.ReactNode;
}

const ROWS: string[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
];

export default function PasscodeKeypad({
  onDigit,
  onDelete,
  disabled = false,
  leftSlot,
}: PasscodeKeypadProps) {
  const handleDigit = (d: string) => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDigit(d);
  };
  const handleDelete = () => {
    if (disabled) return;
    Haptics.selectionAsync();
    onDelete();
  };

  return (
    <View style={styles.pad} accessible={false}>
      {ROWS.map((row) => (
        <View key={row.join("")} style={styles.row}>
          {row.map((d) => (
            <KeyButton
              key={d}
              label={d}
              onPress={() => handleDigit(d)}
              disabled={disabled}
            />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <View style={styles.keySlot}>{leftSlot}</View>
        <KeyButton label="0" onPress={() => handleDigit("0")} disabled={disabled} />
        <View style={styles.keySlot}>
          <DeleteButton onPress={handleDelete} disabled={disabled} />
        </View>
      </View>
    </View>
  );
}

function KeyButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const onIn = () => {
    Animated.spring(scale, {
      toValue: 0.92,
      useNativeDriver: true,
      damping: 14,
      stiffness: 400,
    }).start();
  };
  const onOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 300,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.key,
          {
            backgroundColor: colors.surfaceSecondary,
            opacity: disabled ? 0.4 : 1,
          },
        ]}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={1}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
      >
        <Text
          style={[styles.keyText, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function DeleteButton({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled: boolean;
}) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const onIn = () => {
    Animated.spring(scale, {
      toValue: 0.92,
      useNativeDriver: true,
      damping: 14,
      stiffness: 400,
    }).start();
  };
  const onOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 300,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.deleteBtn, { opacity: disabled ? 0.4 : 1 }]}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={1}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Delete"
        accessibilityHint="Removes the last digit"
        accessibilityState={{ disabled }}
      >
        <Ionicons name="backspace-outline" size={28} color={colors.text} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pad: {
    alignItems: "center",
    gap: KEY_GAP,
  },
  row: {
    flexDirection: "row",
    gap: KEY_GAP,
    alignItems: "center",
  },
  keySlot: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: {
    fontSize: FontSize.title1,
    fontFamily: Fonts.regular,
  },
  deleteBtn: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
