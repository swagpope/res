import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";
import { useCoachStore } from "@/stores/coach";

const TAB_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  fuelscan: { icon: "restaurant", label: "Fuel" },
  liftlog: { icon: "barbell", label: "Lift" },
  coach: { icon: "chatbubble-ellipses", label: "Coach" },
  progress: { icon: "stats-chart", label: "Progress" },
  profile: { icon: "person", label: "You" },
};

function TabItem({
  name,
  focused,
  onPress,
  badge,
}: {
  name: string;
  focused: boolean;
  onPress: () => void;
  badge?: number;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const meta = TAB_META[name] ?? { icon: "ellipse" as const, label: name };

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={meta.label}
      onPress={() => {
        haptic.tap();
        scale.value = withSpring(1.18, { damping: 12, stiffness: 320 });
        setTimeout(() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 300 });
        }, 120);
        onPress();
      }}
      style={styles.tab}
    >
      <View style={[styles.iconWrap, focused && { backgroundColor: colors.primarySoft }]}>
        <Animated.View style={iconStyle}>
          <Ionicons
            name={focused ? meta.icon : (`${meta.icon}-outline` as keyof typeof Ionicons.glyphMap)}
            size={22}
            color={focused ? colors.primary : colors.textSecondary}
          />
        </Animated.View>
        {!!badge && badge > 0 && (
          <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
            <Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text>
          </View>
        )}
      </View>
      <Text
        style={{
          fontFamily: focused ? fonts.heading : fonts.medium,
          fontSize: 10,
          color: focused ? colors.primary : colors.textSecondary,
        }}
      >
        {meta.label}
      </Text>
    </Pressable>
  );
}

/**
 * Structural subset of react-navigation's BottomTabBarProps — typed locally so
 * we don't depend on expo-router's internal @react-navigation packages.
 */
interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: {
    emit: (event: {
      type: "tabPress";
      target?: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
}

/** Floating pill tab bar, hovering above the home indicator. */
export function TabBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const unread = useCoachStore((s) => s.unread);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.elevated,
            borderColor: colors.border,
            shadowColor: colors.primary,
          },
        ]}
      >
        {state.routes.map((route, index) => (
          <TabItem
            key={route.key}
            name={route.name}
            focused={state.index === index}
            badge={route.name === "coach" ? unread : 0}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (state.index !== index && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    borderRadius: 32,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  tab: { alignItems: "center", gap: 2, minWidth: 60, minHeight: 48, justifyContent: "center" },
  iconWrap: {
    width: 44,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: { color: "#FFF", fontSize: 9, fontFamily: fonts.heading },
});
