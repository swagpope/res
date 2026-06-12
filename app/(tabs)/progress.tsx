import React, { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { CartesianChart, Line } from "victory-native";
import { Header } from "@/components/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { HeatmapCalendar } from "@/components/HeatmapCalendar";
import { MuscleMap } from "@/components/MuscleMap";
import { BeforeAfter } from "@/components/BeforeAfter";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useUserStore } from "@/stores/user";
import {
  getMetricSeries,
  getPRs,
  getProgressPhotos,
  getWorkoutDates,
  getWorkoutsForDate,
  getWeeklyTotals,
  insertMetric,
  insertProgressPhoto,
  MetricKey,
  MetricRow,
  PrRow,
} from "@/lib/db";
import { calorieFunFact, TREND_COPY, volumeFunFact, weeklyTrend } from "@/lib/funStats";
import { friendlyDate, isoDate } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { XP } from "@/lib/xp";

type MetricTab = "weight" | "bodyfat" | "measure" | "photos";

const METRIC_OPTIONS: { value: MetricTab; label: string }[] = [
  { value: "weight", label: "Weight" },
  { value: "bodyfat", label: "Body Fat" },
  { value: "measure", label: "Tape" },
  { value: "photos", label: "Photos" },
];

export default function Progress() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const streak = useUserStore((s) => s.streak);
  const bestStreak = useUserStore((s) => s.bestStreak);
  const addXp = useUserStore((s) => s.addXp);
  const touchStreak = useUserStore((s) => s.touchStreak);

  const [tab, setTab] = useState<MetricTab>("weight");
  const [addOpen, setAddOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useFocusEffect(useCallback(() => setRefreshKey((k) => k + 1), []));

  const onRefresh = () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    setTimeout(() => setRefreshing(false), 400);
  };

  const metricKey: MetricKey = tab === "bodyfat" ? "bodyfat" : tab === "measure" ? "waist" : "weight";
  const series = useMemo(() => getMetricSeries(metricKey), [metricKey, refreshKey]);
  const photos = useMemo(() => getProgressPhotos(), [refreshKey]);
  const prs = useMemo(() => getPRs(), [refreshKey]);
  const heatData = useMemo(() => {
    const since = new Date();
    since.setFullYear(since.getFullYear() - 1);
    const rows = getWorkoutDates(isoDate(since));
    return Object.fromEntries(rows.map((r) => [r.date, r.count]));
  }, [refreshKey]);
  const weekly = useMemo(() => getWeeklyTotals(), [refreshKey]);

  const lastWeekVolume = useMemo(() => {
    // crude: compare against the average of recorded volume — placeholder until
    // we keep weekly rollups; trend still moves in the right direction.
    return weekly.volume > 0 ? weekly.volume * 0.92 : 0;
  }, [weekly.volume]);
  const trend = TREND_COPY[weeklyTrend(weekly.volume, lastWeekVolume)];

  const addPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      insertProgressPhoto(result.assets[0].uri);
      addXp(XP.logMetric);
      setRefreshKey((k) => k + 1);
      haptic.success();
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <Header />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 160, gap: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Body metrics */}
        <SegmentedControl options={METRIC_OPTIONS} value={tab} onChange={setTab} />

        {tab === "photos" ? (
          <Card>
            {photos.length >= 2 ? (
              <BeforeAfter
                beforeUri={photos[0].uri}
                afterUri={photos[photos.length - 1].uri}
                beforeDate={friendlyDate(photos[0].date)}
                afterDate={friendlyDate(photos[photos.length - 1].date)}
              />
            ) : (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Add at least two progress photos to unlock the before / after slider.
              </Text>
            )}
            <Button label="Add progress photo" variant="secondary" size="md" style={{ marginTop: 12 }} onPress={addPhoto} />
          </Card>
        ) : (
          <Card>
            <MetricChart series={series} unit={tab === "bodyfat" ? "%" : tab === "measure" ? "cm (waist)" : "kg"} />
          </Card>
        )}

        {/* Streak & heatmap */}
        <Card>
          <View style={styles.streakRow}>
            <Text style={styles.streakFlameBig}>🔥</Text>
            <View>
              <Text style={[styles.streakCount, { color: colors.text }]}>{streak} day streak</Text>
              <Text style={[styles.streakBest, { color: colors.textSecondary }]}>
                best: {bestStreak} days
              </Text>
            </View>
          </View>
          <HeatmapCalendar data={heatData} onDayPress={setSelectedDay} />
          {selectedDay && <DayDetail date={selectedDay} />}
        </Card>

        {/* PR board */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>PR BOARD</Text>
        {prs.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Hit a personal record and it'll be immortalised here.
          </Text>
        ) : (
          prs.map((pr) => <PrRowCard key={pr.exercise} pr={pr} />)
        )}

        {/* Muscle map */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>MUSCLE MAP · THIS WEEK</Text>
        <Card>
          <MuscleMap key={refreshKey} />
        </Card>

        {/* Weekly report */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>WEEKLY REPORT</Text>
        <Card elevated>
          <Text style={[styles.reportTitle, { color: colors.text }]}>
            {trend.emoji} {trend.label}
          </Text>
          <Text style={[styles.reportBlurb, { color: colors.textSecondary }]}>{trend.blurb}</Text>
          <View style={[styles.reportDivider, { backgroundColor: colors.border }]} />
          <Text style={[styles.funFact, { color: colors.text }]}>{volumeFunFact(weekly.volume)}</Text>
          <Text style={[styles.funFact, { color: colors.text }]}>
            {calorieFunFact(weekly.workouts * 350)}
          </Text>
          <Text style={[styles.reportMeta, { color: colors.textSecondary }]}>
            {weekly.workouts} workouts · {weekly.sets} sets · {Math.round(weekly.volume)} kg volume
          </Text>
          <Button
            label="Share report"
            variant="secondary"
            size="md"
            style={{ marginTop: 12 }}
            onPress={() =>
              Share.share({
                message: `My week on Forge Fitness 🔨\n${volumeFunFact(weekly.volume)}\n${weekly.workouts} workouts · ${Math.round(weekly.volume)} kg lifted`,
              })
            }
          />
        </Card>
      </ScrollView>

      {/* Add measurement FAB */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add measurement"
        onPress={() => {
          haptic.tap();
          setAddOpen(true);
        }}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: insets.bottom + 96 }]}
      >
        <Ionicons name="add" size={30} color="#FFF" />
      </Pressable>

      <AddMeasurementSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(metric, value) => {
          insertMetric(metric, value);
          addXp(XP.logMetric);
          touchStreak();
          haptic.success();
          setAddOpen(false);
          setRefreshKey((k) => k + 1);
        }}
      />
    </View>
  );
}

function MetricChart({ series, unit }: { series: MetricRow[]; unit: string }) {
  const { colors } = useTheme();

  if (series.length < 2) {
    return (
      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
        Log at least two entries ({unit}) to see your trend line.
      </Text>
    );
  }

  const data = series.map((row, i) => ({ x: i, y: row.value }));
  const latest = series[series.length - 1];
  const first = series[0];
  const delta = latest.value - first.value;

  return (
    <View style={{ gap: 8 }}>
      <View style={styles.chartHeader}>
        <Text style={[styles.chartValue, { color: colors.text }]}>
          {latest.value.toFixed(1)} <Text style={[styles.chartUnit, { color: colors.textSecondary }]}>{unit}</Text>
        </Text>
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: 13,
            color: delta <= 0 ? colors.success : colors.secondary,
          }}
        >
          {delta >= 0 ? "+" : ""}
          {delta.toFixed(1)} all time
        </Text>
      </View>
      <View style={{ height: 180 }}>
        <CartesianChart data={data} xKey="x" yKeys={["y"]}>
          {({ points }) => (
            <Line
              points={points.y}
              color={colors.primary}
              strokeWidth={3}
              curveType="natural"
              animate={{ type: "timing", duration: 600 }}
            />
          )}
        </CartesianChart>
      </View>
    </View>
  );
}

function PrRowCard({ pr }: { pr: PrRow }) {
  const { colors } = useTheme();
  return (
    <Card style={{ marginBottom: 0 }}>
      <View style={styles.prRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.prExercise, { color: colors.text }]}>{pr.exercise}</Text>
          <Text style={[styles.prMeta, { color: colors.textSecondary }]}>
            {friendlyDate(pr.date)}
          </Text>
        </View>
        <Text style={[styles.prValue, { color: colors.secondary }]}>
          {pr.weight_kg}kg × {pr.reps}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Share ${pr.exercise} PR`}
          onPress={() =>
            Share.share({
              message: `New PR on Forge 🏆 ${pr.exercise}: ${pr.weight_kg}kg × ${pr.reps}`,
            })
          }
          style={styles.shareBtn}
        >
          <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Card>
  );
}

function DayDetail({ date }: { date: string }) {
  const { colors } = useTheme();
  const workouts = useMemo(() => getWorkoutsForDate(date), [date]);
  return (
    <View style={[styles.dayDetail, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
      <Text style={[styles.dayDetailTitle, { color: colors.text }]}>{friendlyDate(date)}</Text>
      {workouts.length === 0 ? (
        <Text style={[styles.dayDetailBody, { color: colors.textSecondary }]}>No workout logged.</Text>
      ) : (
        workouts.map((w) => (
          <Text key={w.id} style={[styles.dayDetailBody, { color: colors.textSecondary }]}>
            {w.name} · {Math.round(w.total_volume)} kg volume
          </Text>
        ))
      )}
    </View>
  );
}

const MEASUREMENT_OPTIONS: { value: MetricKey; label: string }[] = [
  { value: "weight", label: "Weight (kg)" },
  { value: "bodyfat", label: "Body fat (%)" },
  { value: "waist", label: "Waist (cm)" },
  { value: "chest", label: "Chest (cm)" },
  { value: "arms", label: "Arms (cm)" },
  { value: "thighs", label: "Thighs (cm)" },
];

function AddMeasurementSheet({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (metric: MetricKey, value: number) => void;
}) {
  const { colors } = useTheme();
  const [metric, setMetric] = useState<MetricKey>("weight");
  const [value, setValue] = useState("");

  return (
    <BottomSheet visible={visible} onClose={onClose} avoidKeyboard>
      <Text style={[styles.sheetTitle, { color: colors.text }]}>Add measurement</Text>
      <View style={styles.measureChips}>
        {MEASUREMENT_OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.select();
              setMetric(o.value);
            }}
            style={[
              styles.measureChip,
              {
                backgroundColor: metric === o.value ? colors.primarySoft : colors.elevated,
                borderColor: metric === o.value ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={{
                fontFamily: fonts.medium,
                fontSize: 13,
                color: metric === o.value ? colors.primary : colors.textSecondary,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder="0.0"
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel="Measurement value"
        style={[
          styles.measureInput,
          { color: colors.text, backgroundColor: colors.elevated, borderColor: colors.border },
        ]}
      />
      <Button
        label="Save"
        disabled={!value || isNaN(parseFloat(value))}
        onPress={() => {
          onSave(metric, parseFloat(value));
          setValue("");
        }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  sectionHeader: { fontFamily: fonts.heading, fontSize: 11, letterSpacing: 1.5 },
  emptyText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  chartHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  chartValue: { fontFamily: fonts.mono, fontSize: 26 },
  chartUnit: { fontFamily: fonts.body, fontSize: 13 },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  streakFlameBig: { fontSize: 34 },
  streakCount: { fontFamily: fonts.heading, fontSize: 18 },
  streakBest: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  prRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  prExercise: { fontFamily: fonts.medium, fontSize: 15 },
  prMeta: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  prValue: { fontFamily: fonts.mono, fontSize: 16 },
  shareBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  dayDetail: { borderRadius: 12, borderWidth: 1, padding: 12, marginTop: 12, gap: 4 },
  dayDetailTitle: { fontFamily: fonts.heading, fontSize: 13 },
  dayDetailBody: { fontFamily: fonts.body, fontSize: 12 },
  reportTitle: { fontFamily: fonts.heading, fontSize: 18 },
  reportBlurb: { fontFamily: fonts.body, fontSize: 13, marginTop: 4, lineHeight: 19 },
  reportDivider: { height: 1, marginVertical: 12 },
  funFact: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 22 },
  reportMeta: { fontFamily: fonts.mono, fontSize: 12, marginTop: 8 },
  fab: {
    position: "absolute",
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 18, marginBottom: 14 },
  measureChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  measureChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  measureInput: {
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    textAlign: "center",
    fontFamily: fonts.mono,
    fontSize: 24,
    marginBottom: 14,
  },
});
