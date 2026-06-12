import React, { useEffect, useMemo } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

const { width: W, height: H } = Dimensions.get("window");
const COLORS = ["#6C63FF", "#FF6B35", "#00E5A0", "#FFD166", "#4FC3F7", "#FF4D6D"];
const PIECES = 48;

interface PieceSpec {
  x: number;
  drift: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  spin: number;
}

function Piece({ spec, progressKey }: { spec: PieceSpec; progressKey: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = 0;
    t.value = withDelay(
      spec.delay,
      withTiming(1, { duration: spec.duration, easing: Easing.in(Easing.quad) }),
    );
  }, [progressKey, spec, t]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : 1 - (t.value - 0.85) / 0.15,
    transform: [
      { translateX: spec.x + spec.drift * t.value },
      { translateY: -40 + (H + 80) * t.value },
      { rotate: `${spec.spin * t.value}deg` },
      { rotateX: `${spec.spin * 2 * t.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: spec.size,
          height: spec.size * 0.45,
          backgroundColor: spec.color,
          borderRadius: spec.size * 0.15,
        },
        style,
      ]}
    />
  );
}

/**
 * Full-screen confetti burst for PRs and level-ups.
 * Pure Reanimated — runs on the UI thread, no animation assets needed.
 */
export function Confetti({ trigger }: { trigger: number }) {
  const pieces = useMemo<PieceSpec[]>(
    () =>
      Array.from({ length: PIECES }, () => ({
        x: Math.random() * W,
        drift: (Math.random() - 0.5) * 160,
        delay: Math.random() * 350,
        duration: 1400 + Math.random() * 900,
        size: 8 + Math.random() * 8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        spin: (Math.random() - 0.5) * 720,
      })),
    // regenerate trajectories per celebration
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trigger],
  );

  if (trigger === 0) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => (
        <Piece key={`${trigger}-${i}`} spec={p} progressKey={trigger} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: "absolute", top: 0, left: 0 },
});
