import React from "react";
import { Pressable, StyleSheet, Text, TextStyle, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "lg" | "md" | "sm";
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityHint?: string;
}

/** Spring-scaled, haptic button. Minimum 44pt tall at every size. */
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  disabled,
  icon,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "danger"
        ? colors.danger
        : variant === "secondary"
          ? colors.elevated
          : "transparent";
  const fg =
    variant === "primary" || variant === "danger"
      ? "#FFFFFF"
      : variant === "ghost"
        ? colors.primary
        : colors.text;

  const height = size === "lg" ? 56 : size === "md" ? 48 : 44;
  const textStyle: TextStyle = {
    color: fg,
    fontFamily: fonts.heading,
    fontSize: size === "lg" ? 17 : 15,
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(0.96, { damping: 18, stiffness: 320 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
      }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[
        styles.base,
        { backgroundColor: bg, height, opacity: disabled ? 0.45 : 1 },
        variant === "secondary" && { borderWidth: 1, borderColor: colors.border },
        animatedStyle,
        style,
      ]}
    >
      {icon}
      <Text style={textStyle}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 20,
  },
});
