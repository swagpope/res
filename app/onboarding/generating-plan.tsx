import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useOnboardingStore } from "@/stores/onboarding";
import { useUserStore, UserProfile } from "@/stores/user";
import { computeNutritionTargets, generatePlan } from "@/lib/plan";
import { haptic } from "@/lib/haptics";

const MESSAGES = [
  "Analysing your goal...",
  "Building your workout plan...",
  "Setting your nutrition targets...",
  "Your coach is getting ready...",
];

export default function GeneratingPlan() {
  const router = useRouter();
  const { colors } = useTheme();
  const draft = useOnboardingStore();
  const completeOnboarding = useUserStore((s) => s.completeOnboarding);
  const [messageIndex, setMessageIndex] = useState(0);
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(0.9);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1600, easing: Easing.linear }),
      -1,
    );
    pulse.value = withRepeat(withTiming(1.08, { duration: 700 }), -1, true);
  }, [rotation, pulse]);

  useEffect(() => {
    const ticker = setInterval(() => {
      setMessageIndex((i) => Math.min(i + 1, MESSAGES.length - 1));
    }, 1100);

    const finish = setTimeout(() => {
      const profile: UserProfile = {
        name: draft.name.trim() || "Athlete",
        photoUri: draft.photoUri,
        age: draft.age,
        heightCm: draft.heightCm,
        weightKg: draft.weightKg,
        sex: draft.sex,
        goal: draft.goal ?? "general",
        experience: draft.experience ?? "beginner",
        equipment: draft.equipment.length ? draft.equipment : ["no-equipment"],
        trainingDays: draft.trainingDays,
      };
      const targets = computeNutritionTargets(profile);
      const plan = generatePlan(profile);
      completeOnboarding(profile, targets, plan);
      haptic.success();
      router.replace("/(tabs)/fuelscan");
    }, MESSAGES.length * 1100 + 600);

    return () => {
      clearInterval(ticker);
      clearTimeout(finish);
    };
    // Intentionally run once with the draft captured at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.ring,
            { borderColor: colors.elevated, borderTopColor: colors.primary },
            ringStyle,
          ]}
        />
        <Animated.Text style={[styles.logo, { color: colors.text }, logoStyle]}>
          F<Text style={{ color: colors.primary }}>.</Text>
        </Animated.Text>
      </View>

      <Animated.Text
        key={messageIndex}
        entering={FadeIn.duration(300)}
        exiting={FadeOut.duration(200)}
        style={[styles.message, { color: colors.textSecondary }]}
      >
        {MESSAGES[messageIndex]}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 40 },
  center: { width: 140, height: 140, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
  },
  logo: { fontFamily: fonts.heading, fontSize: 56 },
  message: { fontFamily: fonts.medium, fontSize: 15 },
});
