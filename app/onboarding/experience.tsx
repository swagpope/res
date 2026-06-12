import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { OnboardingStep } from "@/components/OnboardingStep";
import { Card } from "@/components/ui/Card";
import { useOnboardingStore } from "@/stores/onboarding";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import type { Experience } from "@/stores/user";

const OPTIONS: { value: Experience; emoji: string; title: string; blurb: string }[] = [
  {
    value: "beginner",
    emoji: "🌱",
    title: "Beginner",
    blurb: "New to training, or coming back after a long break. We'll build your base safely.",
  },
  {
    value: "intermediate",
    emoji: "⚡",
    title: "Intermediate",
    blurb: "1–3 years of consistent training. You know the lifts; now we optimise them.",
  },
  {
    value: "advanced",
    emoji: "🔥",
    title: "Advanced",
    blurb: "3+ years, structured programming, you chase numbers. We'll push intelligently.",
  },
];

export default function ExperienceStep() {
  const router = useRouter();
  const { colors } = useTheme();
  const { experience, set } = useOnboardingStore();

  return (
    <OnboardingStep
      step={3}
      title="Where are you now?"
      subtitle="Honest answer — it shapes how hard your plan pushes."
      ctaDisabled={experience == null}
      onNext={() => router.push("/onboarding/equipment")}
    >
      <View style={styles.list}>
        {OPTIONS.map((o) => {
          const selected = experience === o.value;
          return (
            <Card
              key={o.value}
              onPress={() => set({ experience: o.value })}
              accessibilityLabel={o.title}
              style={{
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
              }}
            >
              <View style={styles.row}>
                <Text style={styles.emoji}>{o.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: colors.text }]}>{o.title}</Text>
                  <Text style={[styles.blurb, { color: colors.textSecondary }]}>{o.blurb}</Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { flexDirection: "row", gap: 14, alignItems: "center" },
  emoji: { fontSize: 28 },
  title: { fontFamily: fonts.heading, fontSize: 16 },
  blurb: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
