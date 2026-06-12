import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { Button } from "./ui/Button";

const TOTAL_STEPS = 6;

interface OnboardingStepProps {
  step: number; // 1-based
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  ctaLabel?: string;
  ctaDisabled?: boolean;
  onNext: () => void;
}

/** One question per screen, thumb-reachable CTA pinned to the bottom. */
export function OnboardingStep({
  step,
  title,
  subtitle,
  children,
  ctaLabel = "Continue",
  ctaDisabled,
  onNext,
}: OnboardingStepProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + 24 }]}>
      <View style={styles.progressRow}>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              {
                backgroundColor: i < step ? colors.primary : colors.elevated,
                flex: i < step ? 1.4 : 1,
              },
            ]}
          />
        ))}
      </View>

      <Animated.View entering={FadeInRight.springify().damping(20)} style={styles.headerBlock}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).springify().damping(20)} style={styles.body}>
        {children}
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button label={ctaLabel} onPress={onNext} disabled={ctaDisabled} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  progressRow: { flexDirection: "row", gap: 6, marginBottom: 28 },
  progressDot: { height: 4, borderRadius: 2 },
  headerBlock: { gap: 8, marginBottom: 24 },
  title: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34 },
  subtitle: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { flex: 1 },
  footer: { paddingTop: 12 },
});
