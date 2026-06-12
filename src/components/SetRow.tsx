import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Reanimated, { SharedValue, useAnimatedStyle } from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";
import { formatWeight, Units } from "@/lib/format";
import type { LoggedSet } from "@/stores/workout";

interface SetRowProps {
  set: LoggedSet;
  index: number;
  units: Units;
  onDelete: () => void;
}

function DeleteAction({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));
  return (
    <Reanimated.View style={[styles.deleteAction, style]}>
      <Ionicons name="trash" size={20} color="#FFFFFF" />
    </Reanimated.View>
  );
}

/** A logged set. Swipe left to delete. */
export function SetRow({ set, index, units, onDelete }: SetRowProps) {
  const { colors } = useTheme();

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={56}
      renderRightActions={(progress) => <DeleteAction progress={progress} />}
      onSwipeableOpen={(direction) => {
        if (direction === "right") {
          haptic.warning();
          onDelete();
        }
      }}
      containerStyle={styles.swipeContainer}
    >
      <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.indexBubble, { backgroundColor: colors.elevated }]}>
          <Text style={[styles.indexText, { color: colors.textSecondary }]}>{index + 1}</Text>
        </View>
        <Text style={[styles.value, { color: colors.text }]}>
          {formatWeight(set.weightKg, units, set.weightKg % 1 === 0 ? 0 : 1)}
        </Text>
        <Text style={[styles.times, { color: colors.textSecondary }]}>×</Text>
        <Text style={[styles.value, { color: colors.text }]}>{set.reps}</Text>
        {set.rpe != null && (
          <Text style={[styles.rpe, { color: colors.textSecondary }]}>RPE {set.rpe}</Text>
        )}
        <View style={{ flex: 1 }} />
        {set.isPr && (
          <View style={[styles.prBadge, { backgroundColor: colors.secondary }]}>
            <Text style={styles.prText}>PR 🏆</Text>
          </View>
        )}
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  swipeContainer: { borderRadius: 14, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  indexBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: { fontFamily: fonts.mono, fontSize: 12 },
  value: { fontFamily: fonts.mono, fontSize: 16 },
  times: { fontFamily: fonts.body, fontSize: 14 },
  rpe: { fontFamily: fonts.body, fontSize: 12 },
  prBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  prText: { fontFamily: fonts.heading, fontSize: 11, color: "#FFFFFF" },
  deleteAction: {
    width: 72,
    backgroundColor: "#E0315B",
    alignItems: "center",
    justifyContent: "center",
  },
});
