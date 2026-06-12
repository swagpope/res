import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";

const HEIGHT = 320;

interface BeforeAfterProps {
  beforeUri: string;
  afterUri: string;
  beforeDate: string;
  afterDate: string;
}

/** Before/after comparison with a draggable centre divider. */
export function BeforeAfter({ beforeUri, afterUri, beforeDate, afterDate }: BeforeAfterProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0.5);
  const start = useSharedValue(0.5);

  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = x.value;
    })
    .onUpdate((e) => {
      if (width === 0) return;
      const next = start.value + e.translationX / width;
      x.value = Math.min(0.95, Math.max(0.05, next));
    });

  const clipStyle = useAnimatedStyle(() => ({
    width: width * x.value,
  }));
  const dividerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: width * x.value - 14 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.frame, { borderColor: colors.border }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityLabel="Before and after photo comparison. Drag to reveal."
      >
        {/* After (full, behind) */}
        <Image source={{ uri: afterUri }} style={styles.photo} />
        {/* Before (clipped overlay) */}
        <Animated.View style={[styles.clip, clipStyle]}>
          <Image source={{ uri: beforeUri }} style={[styles.photo, { width: width || "100%" }]} />
        </Animated.View>

        {/* Divider handle */}
        <Animated.View style={[styles.divider, dividerStyle]}>
          <View style={[styles.dividerLine, { backgroundColor: colors.primary }]} />
          <View style={[styles.knob, { backgroundColor: colors.primary }]}>
            <Text style={styles.knobText}>⇄</Text>
          </View>
        </Animated.View>

        <Text style={[styles.label, styles.labelLeft]}>{beforeDate}</Text>
        <Text style={[styles.label, styles.labelRight]}>{afterDate}</Text>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: HEIGHT,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  photo: { height: HEIGHT, width: "100%" },
  clip: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" },
  divider: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  dividerLine: { position: "absolute", top: 0, bottom: 0, width: 2.5, left: 13 },
  knob: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  knobText: { color: "#FFF", fontSize: 13 },
  label: {
    position: "absolute",
    bottom: 10,
    color: "#FFF",
    fontFamily: fonts.medium,
    fontSize: 11,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  labelLeft: { left: 10 },
  labelRight: { right: 10 },
});
