import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";
import { formatDuration } from "@/lib/format";
import { Button } from "./ui/Button";
import {
  cancelNotification,
  scheduleRestDoneNotification,
} from "@/lib/notifications";
import { useSettingsStore } from "@/stores/settings";

const SIZE = 168;
const STROKE = 10;
const R = SIZE / 2 - STROKE / 2;
const CIRC = 2 * Math.PI * R;

interface RestTimerProps {
  endsAt: number;
  duration: number;
  onAddTime: (seconds: number) => void;
  onSkip: () => void;
  onDone: () => void;
}

/**
 * Slides up automatically after each logged set. Counts down with a circular
 * progress ring; fires a haptic burst + local notification when done so the
 * cue lands even if the app is backgrounded.
 */
export function RestTimer({ endsAt, duration, onAddTime, onSkip, onDone }: RestTimerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const restNotifEnabled = useSettingsStore((s) => s.notifications.restTimer);
  const [remaining, setRemaining] = useState(Math.max(0, (endsAt - Date.now()) / 1000));
  const notifId = useRef<string | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    finished.current = false;
    if (restNotifEnabled) {
      scheduleRestDoneNotification((endsAt - Date.now()) / 1000).then((id) => {
        notifId.current = id;
      });
    }
    const interval = setInterval(() => {
      const left = Math.max(0, (endsAt - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0 && !finished.current) {
        finished.current = true;
        haptic.heavy();
        setTimeout(() => haptic.heavy(), 180);
        onDone();
      }
    }, 250);
    return () => {
      clearInterval(interval);
      cancelNotification(notifId.current);
    };
  }, [endsAt, onDone, restNotifEnabled]);

  const progress = Math.max(0, Math.min(1, remaining / duration));

  return (
    <Animated.View
      entering={SlideInDown.springify().damping(22)}
      exiting={SlideOutDown.duration(200)}
      style={[
        styles.sheet,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          paddingBottom: insets.bottom + 16,
        },
      ]}
    >
      <View style={[styles.handle, { backgroundColor: colors.border }]} />
      <Text style={[styles.title, { color: colors.textSecondary }]}>REST</Text>

      <View style={{ width: SIZE, height: SIZE, alignSelf: "center" }}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.elevated} strokeWidth={STROKE} fill="none" />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={colors.primary}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${CIRC} ${CIRC}`}
            strokeDashoffset={CIRC * (1 - progress)}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <View style={styles.countdown}>
          <Text style={[styles.time, { color: colors.text }]}>
            {formatDuration(remaining)}
          </Text>
          <Text style={[styles.recommended, { color: colors.textSecondary }]}>
            coach recommends {formatDuration(duration)}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button label="+30s" variant="secondary" size="md" style={{ flex: 1 }} onPress={() => onAddTime(30)} />
        <Button label="Skip rest" variant="primary" size="md" style={{ flex: 1 }} onPress={onSkip} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 12,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2 },
  title: { fontFamily: fonts.heading, fontSize: 13, letterSpacing: 2, textAlign: "center" },
  countdown: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  time: { fontFamily: fonts.mono, fontSize: 40 },
  recommended: { fontFamily: fonts.body, fontSize: 11, marginTop: 2 },
  actions: { flexDirection: "row", gap: 12 },
});
