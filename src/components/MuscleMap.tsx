import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Ellipse, Rect } from "react-native-svg";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { SegmentedControl } from "./ui/SegmentedControl";
import { MUSCLE_GROUPS, MuscleGroup, musclesFor } from "@/data/exercises";
import { getWeeklyExerciseVolume } from "@/lib/db";
import { haptic } from "@/lib/haptics";

/**
 * Schematic anatomical heat map. Cool (untrained) → orange → red
 * based on this week's training volume per muscle.
 */

type Region = {
  muscle: MuscleGroup;
  shape: "ellipse" | "rect" | "circle";
  props: Record<string, number>;
};

// Stylised front view (viewBox 0 0 200 360)
const FRONT: Region[] = [
  { muscle: "shoulders", shape: "circle", props: { cx: 62, cy: 92, r: 14 } },
  { muscle: "shoulders", shape: "circle", props: { cx: 138, cy: 92, r: 14 } },
  { muscle: "chest", shape: "ellipse", props: { cx: 100, cy: 112, rx: 34, ry: 20 } },
  { muscle: "biceps", shape: "ellipse", props: { cx: 52, cy: 132, rx: 10, ry: 20 } },
  { muscle: "biceps", shape: "ellipse", props: { cx: 148, cy: 132, rx: 10, ry: 20 } },
  { muscle: "core", shape: "rect", props: { x: 78, y: 138, width: 44, height: 58, rx: 12 } },
  { muscle: "quads", shape: "ellipse", props: { cx: 80, cy: 240, rx: 16, ry: 38 } },
  { muscle: "quads", shape: "ellipse", props: { cx: 120, cy: 240, rx: 16, ry: 38 } },
  { muscle: "calves", shape: "ellipse", props: { cx: 80, cy: 318, rx: 11, ry: 26 } },
  { muscle: "calves", shape: "ellipse", props: { cx: 120, cy: 318, rx: 11, ry: 26 } },
];

const BACK: Region[] = [
  { muscle: "shoulders", shape: "circle", props: { cx: 62, cy: 92, r: 14 } },
  { muscle: "shoulders", shape: "circle", props: { cx: 138, cy: 92, r: 14 } },
  { muscle: "back", shape: "ellipse", props: { cx: 100, cy: 128, rx: 36, ry: 36 } },
  { muscle: "triceps", shape: "ellipse", props: { cx: 52, cy: 132, rx: 10, ry: 20 } },
  { muscle: "triceps", shape: "ellipse", props: { cx: 148, cy: 132, rx: 10, ry: 20 } },
  { muscle: "glutes", shape: "ellipse", props: { cx: 100, cy: 196, rx: 30, ry: 18 } },
  { muscle: "hamstrings", shape: "ellipse", props: { cx: 80, cy: 252, rx: 15, ry: 34 } },
  { muscle: "hamstrings", shape: "ellipse", props: { cx: 120, cy: 252, rx: 15, ry: 34 } },
  { muscle: "calves", shape: "ellipse", props: { cx: 80, cy: 318, rx: 11, ry: 26 } },
  { muscle: "calves", shape: "ellipse", props: { cx: 120, cy: 318, rx: 11, ry: 26 } },
];

function heatColor(ratio: number, base: string): string {
  if (ratio <= 0) return base;
  if (ratio < 0.34) return "#4FC3F7";
  if (ratio < 0.67) return "#FF8C42";
  return "#FF4D4D";
}

export function MuscleMap() {
  const { colors } = useTheme();
  const [view, setView] = useState<"front" | "back">("front");
  const [selected, setSelected] = useState<MuscleGroup | null>(null);

  const { heat, exercisesByMuscle } = useMemo(() => {
    const volumes = getWeeklyExerciseVolume();
    const perMuscle: Record<string, number> = {};
    const byMuscle: Record<string, string[]> = {};
    for (const v of volumes) {
      for (const m of musclesFor(v.exercise)) {
        perMuscle[m] = (perMuscle[m] ?? 0) + v.volume;
        byMuscle[m] = [...(byMuscle[m] ?? []), v.exercise];
      }
    }
    const max = Math.max(1, ...Object.values(perMuscle));
    const heatMap: Record<string, number> = {};
    for (const m of MUSCLE_GROUPS) heatMap[m] = (perMuscle[m] ?? 0) / max;
    return { heat: heatMap, exercisesByMuscle: byMuscle };
  }, []);

  const regions = view === "front" ? FRONT : BACK;

  const renderRegion = (r: Region, i: number) => {
    const fill = heatColor(heat[r.muscle] ?? 0, colors.elevated);
    const common = {
      fill,
      stroke: selected === r.muscle ? colors.primary : colors.border,
      strokeWidth: selected === r.muscle ? 2.5 : 1,
      onPress: () => {
        haptic.select();
        setSelected(r.muscle);
      },
    };
    if (r.shape === "circle") return <Circle key={i} {...common} cx={r.props.cx} cy={r.props.cy} r={r.props.r} />;
    if (r.shape === "rect")
      return <Rect key={i} {...common} x={r.props.x} y={r.props.y} width={r.props.width} height={r.props.height} rx={r.props.rx} />;
    return <Ellipse key={i} {...common} cx={r.props.cx} cy={r.props.cy} rx={r.props.rx} ry={r.props.ry} />;
  };

  return (
    <View style={styles.wrap}>
      <SegmentedControl
        options={[
          { value: "front", label: "Front" },
          { value: "back", label: "Back" },
        ]}
        value={view}
        onChange={setView}
      />
      <Svg width="100%" height={300} viewBox="0 0 200 360">
        {/* head */}
        <Circle cx={100} cy={48} r={20} fill={colors.elevated} stroke={colors.border} strokeWidth={1} />
        {regions.map(renderRegion)}
      </Svg>
      {selected && (
        <View style={[styles.detail, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
          <Text style={[styles.detailTitle, { color: colors.text }]}>
            {selected.charAt(0).toUpperCase() + selected.slice(1)}
          </Text>
          <Text style={[styles.detailBody, { color: colors.textSecondary }]}>
            {exercisesByMuscle[selected]?.length
              ? `Trained this week by: ${[...new Set(exercisesByMuscle[selected])].join(", ")}`
              : "Not trained this week — your coach can suggest something."}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  detail: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  detailTitle: { fontFamily: fonts.heading, fontSize: 14 },
  detailBody: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
});
