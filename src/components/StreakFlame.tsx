import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";

interface StreakFlameProps {
  streak: number;
  onPress?: () => void;
}

/**
 * Animated flame that grows and intensifies with streak length.
 * Lives in the persistent header of every tab.
 */
export function StreakFlame({ streak, onPress }: StreakFlameProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  // Bigger streak → bigger, livelier flame.
  const intensity = Math.min(1, streak / 30);
  const size = 18 + intensity * 8;
  const lit = streak > 0;

  useEffect(() => {
    if (!lit) return;
    scale.value = withRepeat(
      withSequence(
        withTiming(1 + 0.06 + intensity * 0.1, { duration: 600, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, [lit, intensity, scale]);

  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${streak} day streak`}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={[styles.pill, { backgroundColor: colors.elevated, borderColor: colors.border }]}
    >
      <Animated.View style={flameStyle}>
        <Ionicons
          name="flame"
          size={size}
          color={lit ? colors.secondary : colors.textSecondary}
        />
      </Animated.View>
      <Text style={[styles.label, { color: lit ? colors.text : colors.textSecondary }]}>
        {streak} Day{streak === 1 ? "" : "s"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
  },
  label: { fontFamily: fonts.heading, fontSize: 14 },
});
