import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";
import { clamp } from "@/lib/format";

interface WaterTrackerProps {
  ml: number;
  targetMl: number;
  onAdd: (ml: number) => void;
}

/** Sticky water widget with an animated fill bar and quick-add buttons. */
export function WaterTracker({ ml, targetMl, onAdd }: WaterTrackerProps) {
  const { colors } = useTheme();
  const fill = useSharedValue(0);

  useEffect(() => {
    fill.value = withSpring(clamp(ml / targetMl, 0, 1), { damping: 20, stiffness: 160 });
  }, [ml, targetMl, fill]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.value * 100}%`,
  }));

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityLabel={`Water: ${ml} of ${targetMl} millilitres`}
    >
      <View style={styles.row}>
        <View style={styles.titleRow}>
          <Ionicons name="water" size={18} color="#4FC3F7" />
          <Text style={[styles.title, { color: colors.text }]}>Water</Text>
        </View>
        <Text style={[styles.amount, { color: colors.textSecondary }]}>
          <Text style={{ color: colors.text, fontFamily: fonts.mono }}>{ml}</Text> / {targetMl} ml
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.elevated }]}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>

      <View style={styles.buttons}>
        {[250, 500].map((amount) => (
          <Pressable
            key={amount}
            accessibilityRole="button"
            accessibilityLabel={`Add ${amount} millilitres`}
            onPress={() => {
              haptic.log();
              onAdd(amount);
            }}
            style={[styles.quickBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
          >
            <Text style={[styles.quickLabel, { color: colors.text }]}>+{amount}ml</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove 250 millilitres"
          onPress={() => {
            haptic.tap();
            onAdd(-250);
          }}
          style={[styles.quickBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
        >
          <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>−250</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontFamily: fonts.heading, fontSize: 15 },
  amount: { fontFamily: fonts.body, fontSize: 13 },
  track: { height: 10, borderRadius: 5, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 5, backgroundColor: "#4FC3F7" },
  buttons: { flexDirection: "row", gap: 10 },
  quickBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontFamily: fonts.medium, fontSize: 14 },
});
