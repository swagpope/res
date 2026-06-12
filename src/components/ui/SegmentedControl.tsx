import React from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const width = useSharedValue(0);
  const index = options.findIndex((o) => o.value === value);
  const position = useSharedValue(index);

  const onLayout = (e: LayoutChangeEvent) => {
    width.value = e.nativeEvent.layout.width;
  };

  const indicator = useAnimatedStyle(() => {
    const segW = width.value / options.length;
    return {
      width: segW - 6,
      transform: [{ translateX: withSpring(position.value * segW + 3, { damping: 22, stiffness: 300 }) }],
    };
  });

  return (
    <View
      onLayout={onLayout}
      style={[styles.track, { backgroundColor: colors.elevated, borderColor: colors.border }]}
      accessibilityRole="tablist"
    >
      <Animated.View
        style={[styles.indicator, { backgroundColor: colors.surface, borderColor: colors.border }, indicator]}
      />
      {options.map((o, i) => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          style={styles.segment}
          onPress={() => {
            haptic.select();
            position.value = i;
            onChange(o.value);
          }}
        >
          <Text
            style={{
              fontFamily: o.value === value ? fonts.heading : fonts.medium,
              fontSize: 13,
              color: o.value === value ? colors.text : colors.textSecondary,
            }}
          >
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  indicator: {
    position: "absolute",
    top: 3,
    bottom: 3,
    borderRadius: 11,
    borderWidth: 1,
  },
  segment: { flex: 1, alignItems: "center", justifyContent: "center" },
});
