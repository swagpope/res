import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { OnboardingStep } from "@/components/OnboardingStep";
import { useOnboardingStore } from "@/stores/onboarding";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";
import { WEEKDAY_LABELS } from "@/lib/plan";

export default function TrainingDays() {
  const router = useRouter();
  const { colors } = useTheme();
  const { trainingDays, set } = useOnboardingStore();

  return (
    <OnboardingStep
      step={5}
      title="How many days a week?"
      subtitle="Consistency beats intensity. Pick what you'll actually do."
      ctaLabel="Build my plan"
      onNext={() => router.push("/onboarding/generating-plan")}
    >
      <View style={styles.numberRow}>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => {
          const selected = trainingDays === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${n} days per week`}
              accessibilityState={{ selected }}
              onPress={() => {
                haptic.select();
                set({ trainingDays: n });
              }}
              style={[
                styles.numberCell,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.numberText, { color: selected ? "#FFF" : colors.text }]}
              >
                {n}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.weekPreview}>
        {WEEKDAY_LABELS.map((label, i) => {
          // Same spread logic as the plan generator for a live preview.
          const spread: number[][] = [
            [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6],
          ];
          const active = spread[trainingDays - 1].includes(i);
          return (
            <View key={label} style={styles.dayCol}>
              <Text style={[styles.dayLabel, { color: colors.textSecondary }]}>{label}</Text>
              <View
                style={[
                  styles.dayDot,
                  {
                    backgroundColor: active ? colors.secondary : colors.elevated,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {trainingDays <= 2
          ? "Full-body sessions to make every visit count."
          : trainingDays <= 4
            ? "A push / pull / legs rotation — the classic for a reason."
            : "High frequency — recovery and food become your superpowers."}
      </Text>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  numberRow: { flexDirection: "row", gap: 8 },
  numberCell: {
    flex: 1,
    aspectRatio: 0.8,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: { fontFamily: fonts.mono, fontSize: 20 },
  weekPreview: { flexDirection: "row", gap: 8, marginTop: 28 },
  dayCol: { flex: 1, alignItems: "center", gap: 8 },
  dayLabel: { fontFamily: fonts.medium, fontSize: 11 },
  dayDot: { width: 14, height: 14, borderRadius: 7 },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: 24, textAlign: "center" },
});
