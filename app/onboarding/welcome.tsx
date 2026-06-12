import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { Button } from "@/components/ui/Button";

export default function Welcome() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const glow = useSharedValue(0.6);

  useEffect(() => {
    glow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.6, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, [glow]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.18,
    transform: [{ scale: 0.95 + glow.value * 0.08 }],
  }));

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <View style={styles.hero}>
        <Animated.View style={[styles.glow, { backgroundColor: colors.primary }, glowStyle]} />
        <Animated.Text
          entering={FadeInDown.delay(150).springify().damping(18)}
          style={[styles.logo, { color: colors.text }]}
        >
          FORGE<Text style={{ color: colors.primary }}>.</Text>
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(350).springify().damping(18)}
          style={[styles.tagline, { color: colors.textSecondary }]}
        >
          Your AI coach. Your iron will.{"\n"}One rep at a time.
        </Animated.Text>
      </View>

      <Animated.View
        entering={FadeInDown.delay(600).springify().damping(18)}
        style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}
      >
        <Button label="Let's Build You" onPress={() => router.push("/onboarding/personal-details")} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  hero: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20 },
  // Soft animated halo behind the wordmark (opacity driven by Reanimated).
  glow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    opacity: 0.14,
  },
  logo: { fontFamily: fonts.heading, fontSize: 56, letterSpacing: 2 },
  tagline: { fontFamily: fonts.medium, fontSize: 16, textAlign: "center", lineHeight: 24 },
  footer: {},
});
