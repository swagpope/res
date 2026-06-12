import React, { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useUserStore } from "@/stores/user";
import { useWorkoutStore } from "@/stores/workout";
import { todaysPlannedDay, WEEKDAY_LABELS } from "@/lib/plan";
import {
  addSupplement,
  getRecentWorkouts,
  getSetsForWorkout,
  getSupplementLogsForDate,
  getSupplements,
  logSupplement,
  SupplementTiming,
  WorkoutRow,
} from "@/lib/db";
import { friendlyDate, formatDuration, isoDate } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { useUserStore as userStore } from "@/stores/user";
import { XP } from "@/lib/xp";

export default function LiftLog() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const plan = useUserStore((s) => s.plan);
  const startWorkout = useWorkoutStore((s) => s.startWorkout);
  const activeWorkoutId = useWorkoutStore((s) => s.workoutId);

  const [recent, setRecent] = useState<WorkoutRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [suppOpen, setSuppOpen] = useState(false);

  const planned = todaysPlannedDay(plan);

  const load = useCallback(() => setRecent(getRecentWorkouts()), []);
  useFocusEffect(load);

  const onRefresh = () => {
    setRefreshing(true);
    load();
    setTimeout(() => setRefreshing(false), 400);
  };

  const begin = (usePlan: boolean) => {
    startWorkout(usePlan ? planned : null);
    router.push("/workout/active");
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <Header />
      <View style={styles.subHeader}>
        <Text style={[styles.tabTitle, { color: colors.text }]}>LiftLog</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Supplement log"
          onPress={() => {
            haptic.tap();
            setSuppOpen(true);
          }}
          style={styles.suppBtn}
        >
          <Ionicons name="medkit-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 160, gap: 12 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {activeWorkoutId != null && (
          <Card
            onPress={() => router.push("/workout/active")}
            style={{ borderColor: colors.secondary }}
            accessibilityLabel="Resume workout in progress"
          >
            <View style={styles.resumeRow}>
              <Ionicons name="play-circle" size={22} color={colors.secondary} />
              <Text style={[styles.resumeText, { color: colors.text }]}>
                Workout in progress — tap to resume
              </Text>
            </View>
          </Card>
        )}

        {/* Today's planned workout */}
        <Card elevated>
          <Text style={[styles.planLabel, { color: colors.textSecondary }]}>
            TODAY · {WEEKDAY_LABELS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1].toUpperCase()}
          </Text>
          {planned ? (
            <>
              <Text style={[styles.planTitle, { color: colors.text }]}>{planned.name}</Text>
              <Text style={[styles.planFocus, { color: colors.textSecondary }]}>{planned.focus}</Text>
              <View style={styles.planExercises}>
                {planned.exercises.map((e) => (
                  <Text key={e.name} style={[styles.planExercise, { color: colors.textSecondary }]}>
                    • {e.name} — {e.sets}×{e.reps}
                  </Text>
                ))}
              </View>
              <Button label="Start Workout" onPress={() => begin(true)} style={{ marginTop: 14 }} />
            </>
          ) : (
            <>
              <Text style={[styles.planTitle, { color: colors.text }]}>Rest Day</Text>
              <Text style={[styles.planFocus, { color: colors.textSecondary }]}>
                Recovery builds the muscle you trained for. Feel like moving anyway?
              </Text>
              <Button
                label="Start a freestyle session"
                variant="secondary"
                onPress={() => begin(false)}
                style={{ marginTop: 14 }}
              />
            </>
          )}
        </Card>

        {/* Recent workouts */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>RECENT WORKOUTS</Text>
        {recent.length === 0 && (
          <Text style={[styles.empty, { color: colors.textSecondary }]}>
            Your finished sessions will land here.
          </Text>
        )}
        {recent.map((w) => (
          <RecentWorkoutCard key={w.id} workout={w} />
        ))}
      </ScrollView>

      {/* FAB — blank workout */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start a blank workout"
        onPress={() => {
          haptic.tap();
          begin(false);
        }}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: insets.bottom + 96 }]}
      >
        <Ionicons name="add" size={30} color="#FFF" />
      </Pressable>

      <SupplementSheet visible={suppOpen} onClose={() => setSuppOpen(false)} />
    </View>
  );
}

function RecentWorkoutCard({ workout }: { workout: WorkoutRow }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const sets = expanded ? getSetsForWorkout(workout.id) : [];
  const durationSec =
    workout.finished_at != null ? (workout.finished_at - workout.started_at) / 1000 : 0;

  return (
    <Card onPress={() => setExpanded((e) => !e)} accessibilityLabel={`${workout.name}, ${friendlyDate(workout.date)}`}>
      <View style={styles.recentRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.recentName, { color: colors.text }]}>{workout.name}</Text>
          <Text style={[styles.recentMeta, { color: colors.textSecondary }]}>
            {friendlyDate(workout.date)} · {formatDuration(durationSec)} ·{" "}
            {Math.round(workout.total_volume)} kg volume
          </Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.textSecondary}
        />
      </View>
      {expanded && (
        <View style={styles.recentSets}>
          {sets.map((s) => (
            <Text key={s.id} style={[styles.recentSet, { color: colors.textSecondary }]}>
              {s.exercise}: {s.weight_kg}kg × {s.reps}
              {s.rpe != null ? ` @${s.rpe}` : ""}
            </Text>
          ))}
        </View>
      )}
    </Card>
  );
}

const TIMINGS: { value: SupplementTiming; label: string }[] = [
  { value: "pre", label: "Pre" },
  { value: "intra", label: "Intra" },
  { value: "post", label: "Post" },
];

function SupplementSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [name, setName] = useState("");
  const [version, setVersion] = useState(0);
  const supplements = visible ? getSupplements() : [];
  const todayLogs = visible ? getSupplementLogsForDate(isoDate()) : [];

  return (
    <BottomSheet visible={visible} onClose={onClose} avoidKeyboard>
      <Text style={[styles.sheetTitle, { color: colors.text }]}>Supplements</Text>

      {supplements.map((s) => {
        const logged = todayLogs.filter((l) => l.supplement_id === s.id).map((l) => l.timing);
        return (
          <View key={s.id} style={styles.suppRow}>
            <Text style={[styles.suppName, { color: colors.text }]}>{s.name}</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {TIMINGS.map((t) => {
                const done = logged.includes(t.value);
                return (
                  <Pressable
                    key={t.value}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.name} ${t.label} workout`}
                    onPress={() => {
                      if (done) return;
                      haptic.log();
                      logSupplement(s.id, t.value);
                      userStore.getState().addXp(XP.logSupplement);
                      setVersion((v) => v + 1);
                    }}
                    style={[
                      styles.timingChip,
                      {
                        backgroundColor: done ? colors.primarySoft : colors.elevated,
                        borderColor: done ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.medium,
                        fontSize: 12,
                        color: done ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {done ? `${t.label} ✓` : t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}

      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Add supplement (e.g. Creatine)"
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.suppInput,
            { color: colors.text, backgroundColor: colors.elevated, borderColor: colors.border },
          ]}
        />
        <Button
          label="Add"
          size="md"
          disabled={!name.trim()}
          onPress={() => {
            addSupplement(name);
            setName("");
            setVersion((v) => v + 1);
          }}
        />
      </View>
      {version > 0 && <View />}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  tabTitle: { fontFamily: fonts.heading, fontSize: 24 },
  suppBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  resumeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  resumeText: { fontFamily: fonts.medium, fontSize: 14 },
  planLabel: { fontFamily: fonts.heading, fontSize: 11, letterSpacing: 1.5 },
  planTitle: { fontFamily: fonts.heading, fontSize: 22, marginTop: 6 },
  planFocus: { fontFamily: fonts.body, fontSize: 13, marginTop: 2 },
  planExercises: { marginTop: 10, gap: 3 },
  planExercise: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  sectionHeader: { fontFamily: fonts.heading, fontSize: 11, letterSpacing: 1.5, marginTop: 12 },
  empty: { fontFamily: fonts.body, fontSize: 13 },
  recentRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  recentName: { fontFamily: fonts.heading, fontSize: 15 },
  recentMeta: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  recentSets: { marginTop: 10, gap: 2 },
  recentSet: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 18 },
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
  suppRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
  },
  suppName: { fontFamily: fonts.medium, fontSize: 15, flex: 1 },
  timingChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  suppInput: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 14,
  },
});
