import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { levelForXp, levelProgress } from "@/lib/xp";
import { haptic } from "@/lib/haptics";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface XPRingProps {
  xp: number;
  size?: number;
  onPress?: () => void;
}

/** Circular level-progress badge for the header. Tap → gamification screen. */
export function XPRing({ xp, size = 44, onPress }: XPRingProps) {
  const { colors } = useTheme();
  const stroke = 3.5;
  const r = size / 2 - stroke / 2;
  const circumference = 2 * Math.PI * r;
  const progress = useSharedValue(0);
  const { level } = levelForXp(xp);

  useEffect(() => {
    progress.value = withTiming(levelProgress(xp), {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [xp, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Level ${level.name}, ${xp} XP`}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.elevated}
          strokeWidth={stroke}
          fill={colors.surface}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.primary}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.emoji}>
        <Text style={{ fontSize: size * 0.4 }}>{level.emoji}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  emoji: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
