import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useUserStore } from "@/stores/user";
import { StreakFlame } from "./StreakFlame";
import { XPRing } from "./XPRing";
import { haptic } from "@/lib/haptics";

interface HeaderProps {
  onStreakPress?: () => void;
}

/**
 * Persistent header: wordmark left, streak flame centre,
 * XP ring + theme toggle right.
 */
export function Header({ onStreakPress }: HeaderProps) {
  const { colors, isDark, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const streak = useUserStore((s) => s.streak);
  const xp = useUserStore((s) => s.xp);

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.bg }]}>
      <Text style={[styles.wordmark, { color: colors.text }]}>
        FORGE<Text style={{ color: colors.primary }}>.</Text>
      </Text>

      <StreakFlame streak={streak} onPress={onStreakPress ?? (() => router.push("/(tabs)/progress"))} />

      <View style={styles.right}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isDark ? "Switch to light mode" : "Switch to dark mode"}
          onPress={() => {
            haptic.select();
            setMode(isDark ? "light" : "dark");
          }}
          style={styles.themeToggle}
        >
          <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={20} color={colors.textSecondary} />
        </Pressable>
        <XPRing xp={xp} onPress={() => router.push("/(tabs)/profile")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  wordmark: { fontFamily: fonts.heading, fontSize: 19, letterSpacing: 1 },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  themeToggle: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
