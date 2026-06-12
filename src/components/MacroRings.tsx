import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/theme/ThemeContext";
import { fonts, ThemeColors } from "@/theme/colors";
import { clamp } from "@/lib/format";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 224;
const CENTER = SIZE / 2;
const STROKE = 11;
const GAP = 15;

interface RingProps {
  radius: number;
  progress: number; // 0..1+ (over 1 = over target)
  color: string;
  trackColor: string;
  delay: number;
}

function Ring({ radius, progress, color, trackColor, delay }: RingProps) {
  const circumference = 2 * Math.PI * radius;
  const animated = useSharedValue(0);

  useEffect(() => {
    animated.value = withDelay(
      delay,
      withTiming(clamp(progress, 0, 1), {
        duration: 900,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [progress, animated, delay]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value),
  }));

  return (
    <>
      <Circle
        cx={CENTER}
        cy={CENTER}
        r={radius}
        stroke={trackColor}
        strokeWidth={STROKE}
        fill="none"
      />
      <AnimatedCircle
        cx={CENTER}
        cy={CENTER}
        r={radius}
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        animatedProps={animatedProps}
        transform={`rotate(-90 ${CENTER} ${CENTER})`}
      />
    </>
  );
}

/** green on track → amber approaching → red over */
function statusColor(progress: number, colors: ThemeColors): string {
  if (progress > 1.05) return colors.danger;
  if (progress > 0.9) return colors.warning;
  return colors.success;
}

interface MacroRingsProps {
  calories: number;
  caloriesTarget: number;
  protein: number;
  proteinTarget: number;
  carbs: number;
  carbsTarget: number;
  fat: number;
  fatTarget: number;
}

export function MacroRings(props: MacroRingsProps) {
  const { colors } = useTheme();
  const calP = props.calories / Math.max(1, props.caloriesTarget);
  const proP = props.protein / Math.max(1, props.proteinTarget);
  const carbP = props.carbs / Math.max(1, props.carbsTarget);
  const fatP = props.fat / Math.max(1, props.fatTarget);

  const legend = [
    { label: "Protein", value: props.protein, target: props.proteinTarget, p: proP },
    { label: "Carbs", value: props.carbs, target: props.carbsTarget, p: carbP },
    { label: "Fat", value: props.fat, target: props.fatTarget, p: fatP },
  ];

  return (
    <View
      style={styles.wrap}
      accessibilityLabel={`${Math.round(props.calories)} of ${props.caloriesTarget} calories. Protein ${Math.round(props.protein)} of ${props.proteinTarget} grams.`}
    >
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE}>
          <Ring
            radius={CENTER - STROKE / 2}
            progress={calP}
            color={statusColor(calP, colors)}
            trackColor={colors.elevated}
            delay={0}
          />
          <Ring
            radius={CENTER - STROKE / 2 - GAP}
            progress={proP}
            color={colors.primary}
            trackColor={colors.elevated}
            delay={120}
          />
          <Ring
            radius={CENTER - STROKE / 2 - GAP * 2}
            progress={carbP}
            color={colors.secondary}
            trackColor={colors.elevated}
            delay={240}
          />
          <Ring
            radius={CENTER - STROKE / 2 - GAP * 3}
            progress={fatP}
            color={statusColor(fatP, colors) === colors.danger ? colors.danger : "#4FC3F7"}
            trackColor={colors.elevated}
            delay={360}
          />
        </Svg>
        <View style={styles.centerLabel}>
          <Text style={[styles.kcal, { color: colors.text }]}>
            {Math.round(props.calories)}
          </Text>
          <Text style={[styles.kcalSub, { color: colors.textSecondary }]}>
            / {props.caloriesTarget} kcal
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        {legend.map((m) => (
          <View key={m.label} style={styles.legendItem}>
            <Text style={[styles.legendValue, { color: colors.text }]}>
              {Math.round(m.value)}g
            </Text>
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              {m.label} · {m.target}g
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 16 },
  centerLabel: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  kcal: { fontFamily: fonts.mono, fontSize: 36 },
  kcalSub: { fontFamily: fonts.medium, fontSize: 13 },
  legend: { flexDirection: "row", gap: 24 },
  legendItem: { alignItems: "center" },
  legendValue: { fontFamily: fonts.mono, fontSize: 17 },
  legendLabel: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
});
