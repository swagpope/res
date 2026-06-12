import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { OnboardingStep } from "@/components/OnboardingStep";
import { Card } from "@/components/ui/Card";
import { useOnboardingStore } from "@/stores/onboarding";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import type { EquipmentOption } from "@/stores/user";

const OPTIONS: { value: EquipmentOption; icon: keyof typeof Ionicons.glyphMap; title: string; blurb: string }[] = [
  { value: "commercial-gym", icon: "business", title: "Commercial Gym", blurb: "Full racks, machines, cables" },
  { value: "home-gym", icon: "home", title: "Home Gym", blurb: "Some weights and bars at home" },
  { value: "no-equipment", icon: "body", title: "No Equipment", blurb: "Bodyweight only — anywhere" },
];

export default function Equipment() {
  const router = useRouter();
  const { colors } = useTheme();
  const { equipment, toggleEquipment } = useOnboardingStore();

  return (
    <OnboardingStep
      step={4}
      title="What can you train with?"
      subtitle="Pick everything that applies — your plan adapts."
      ctaDisabled={equipment.length === 0}
      onNext={() => router.push("/onboarding/training-days")}
    >
      <View style={styles.list}>
        {OPTIONS.map((o) => {
          const selected = equipment.includes(o.value);
          return (
            <Card
              key={o.value}
              onPress={() => toggleEquipment(o.value)}
              accessibilityLabel={o.title}
              style={{
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
              }}
            >
              <View style={styles.row}>
                <Ionicons
                  name={o.icon}
                  size={24}
                  color={selected ? colors.primary : colors.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: colors.text }]}>{o.title}</Text>
                  <Text style={[styles.blurb, { color: colors.textSecondary }]}>{o.blurb}</Text>
                </View>
                <Ionicons
                  name={selected ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={selected ? colors.success : colors.border}
                />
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
  title: { fontFamily: fonts.heading, fontSize: 16 },
  blurb: { fontFamily: fonts.body, fontSize: 13, marginTop: 2 },
});
