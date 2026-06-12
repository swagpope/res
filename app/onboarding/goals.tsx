import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { OnboardingStep } from "@/components/OnboardingStep";
import { Card } from "@/components/ui/Card";
import { DrumPicker } from "@/components/DrumPicker";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useOnboardingStore } from "@/stores/onboarding";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import type { Goal } from "@/stores/user";

const GOALS: { value: Goal; icon: keyof typeof Ionicons.glyphMap; title: string; blurb: string }[] = [
  { value: "lose-fat", icon: "flame", title: "Lose Fat", blurb: "Lean out while keeping muscle" },
  { value: "build-muscle", icon: "barbell", title: "Build Muscle", blurb: "Add size and strength" },
  { value: "endurance", icon: "pulse", title: "Endurance", blurb: "Go longer, recover faster" },
  { value: "general", icon: "sparkles", title: "General Fitness", blurb: "Feel great, move well" },
];

const AGES = Array.from({ length: 83 }, (_, i) => i + 13);
const HEIGHTS = Array.from({ length: 91 }, (_, i) => i + 130);
const WEIGHTS = Array.from({ length: 161 }, (_, i) => i + 40);

export default function Goals() {
  const router = useRouter();
  const { colors } = useTheme();
  const { age, heightCm, weightKg, sex, goal, set } = useOnboardingStore();

  return (
    <OnboardingStep
      step={2}
      title="Your blueprint"
      subtitle="We use this to set your calorie and macro targets."
      ctaDisabled={goal == null}
      onNext={() => router.push("/onboarding/experience")}
    >
      <View style={styles.pickers}>
        <DrumPicker label="Age" values={AGES} value={age} onChange={(v) => set({ age: v })} />
        <DrumPicker
          label="Height"
          values={HEIGHTS}
          value={heightCm}
          format={(v) => `${v} cm`}
          onChange={(v) => set({ heightCm: v })}
        />
        <DrumPicker
          label="Weight"
          values={WEIGHTS}
          value={Math.round(weightKg)}
          format={(v) => `${v} kg`}
          onChange={(v) => set({ weightKg: v })}
        />
      </View>

      <View style={{ marginTop: 16 }}>
        <SegmentedControl
          options={[
            { value: "male", label: "Male" },
            { value: "female", label: "Female" },
          ]}
          value={sex}
          onChange={(v) => set({ sex: v })}
        />
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PRIMARY GOAL</Text>
      <View style={styles.goalGrid}>
        {GOALS.map((g) => {
          const selected = goal === g.value;
          return (
            <Card
              key={g.value}
              onPress={() => set({ goal: g.value })}
              accessibilityLabel={g.title}
              style={{
                flexBasis: "47%",
                flexGrow: 1,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
              }}
            >
              <Ionicons
                name={g.icon}
                size={22}
                color={selected ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.goalTitle, { color: colors.text }]}>{g.title}</Text>
              <Text style={[styles.goalBlurb, { color: colors.textSecondary }]}>{g.blurb}</Text>
            </Card>
          );
        })}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  pickers: { flexDirection: "row", gap: 8 },
  sectionLabel: {
    fontFamily: fonts.heading,
    fontSize: 11,
    letterSpacing: 1.5,
    marginTop: 20,
    marginBottom: 10,
  },
  goalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  goalTitle: { fontFamily: fonts.heading, fontSize: 15, marginTop: 8 },
  goalBlurb: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
});
