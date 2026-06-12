import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useKeepAwake } from "expo-keep-awake";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { Button } from "@/components/ui/Button";
import { SetRow } from "@/components/SetRow";
import { RestTimer } from "@/components/RestTimer";
import { Confetti } from "@/components/Confetti";
import { lastSessionBest, lastSessionSummary, useWorkoutStore } from "@/stores/workout";
import { useSettingsStore } from "@/stores/settings";
import { fromDisplayWeight, formatWeight } from "@/lib/format";
import { findExercise } from "@/data/exercises";
import { haptic } from "@/lib/haptics";

/** AI-recommended rest by rep range: heavy → longer. */
function recommendedRest(reps: number): number {
  if (reps <= 5) return 180;
  if (reps <= 8) return 120;
  return 90;
}

export default function ActiveWorkout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const gymMode = useSettingsStore((s) => s.gymMode);
  const units = useSettingsStore((s) => s.units);
  useKeepAwake(); // Gym Mode: screen stays on during a session

  const {
    workoutName,
    exercises,
    currentExerciseIndex,
    selectExercise,
    logSet,
    setRpe,
    removeSet,
    restEndsAt,
    restDuration,
    startRest,
    clearRest,
    finish,
    cancel,
  } = useWorkoutStore();

  const [weightInput, setWeightInput] = useState("");
  const [repsInput, setRepsInput] = useState("");
  const [rpePromptSetId, setRpePromptSetId] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(0);

  const exercise = exercises[currentExerciseIndex];
  const lastTime = useMemo(
    () => (exercise ? lastSessionSummary(exercise.name) : null),
    [exercise?.name],
  );
  const lastBest = useMemo(
    () => (exercise ? lastSessionBest(exercise.name) : null),
    [exercise?.name],
  );

  const muscles = exercise ? findExercise(exercise.name)?.muscles ?? [] : [];

  // Progressive overload: best set this session vs last session
  const overload = useMemo(() => {
    if (!exercise || !lastBest || exercise.sets.length === 0) return null;
    const best = exercise.sets.reduce((a, b) =>
      b.weightKg * b.reps > a.weightKg * a.reps ? b : a,
    );
    const now = best.weightKg * best.reps;
    const prev = lastBest.weightKg * lastBest.reps;
    if (now > prev) return "beat" as const;
    if (now === prev) return "matched" as const;
    return "behind" as const;
  }, [exercise, lastBest]);

  const onLogSet = () => {
    const weight = fromDisplayWeight(parseFloat(weightInput) || 0, units);
    const reps = parseInt(repsInput, 10) || 0;
    if (reps <= 0) {
      haptic.error();
      return;
    }
    const { isPr } = logSet(weight, reps);
    if (isPr) {
      haptic.heavy();
      setConfetti((c) => c + 1);
    } else {
      haptic.log();
    }
    const setId = useWorkoutStore
      .getState()
      .exercises[currentExerciseIndex]?.sets.slice(-1)[0]?.id;
    setRpePromptSetId(setId ?? null);
    startRest(recommendedRest(reps));
  };

  const onFinish = () => {
    const summary = finish();
    if (summary.sets === 0) {
      router.back();
      return;
    }
    haptic.success();
    Alert.alert(
      summary.prs > 0 ? `🏆 ${summary.prs} new PR${summary.prs > 1 ? "s" : ""}!` : "Workout forged 💪",
      `${summary.sets} sets · ${Math.round(summary.volume)} kg total volume${summary.leveledUp ? "\n\n⬆️ LEVEL UP!" : ""}`,
      [{ text: "Done", onPress: () => router.back() }],
    );
  };

  const onCancel = () => {
    Alert.alert("Discard workout?", "Sets you logged in this session will be removed.", [
      { text: "Keep going", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          cancel();
          router.back();
        },
      },
    ]);
  };

  if (!exercise) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + 12 }]}>
        <SessionTopBar name={workoutName} onClose={onCancel} />
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Pick your first exercise</Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
            Search the library or point your camera at an unknown machine.
          </Text>
          <Button
            label="Add Exercise"
            onPress={() => router.push("/workout/exercise-picker")}
            style={{ alignSelf: "stretch" }}
          />
        </View>
      </View>
    );
  }

  const giant = gymMode;

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={{ flex: 1, paddingTop: insets.top + 12 }}>
        <SessionTopBar name={workoutName} onClose={onCancel} />

        {/* Exercise switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.exerciseChips}
        >
          {exercises.map((e, i) => (
            <Pressable
              key={e.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === currentExerciseIndex }}
              onPress={() => {
                haptic.select();
                selectExercise(i);
              }}
              style={[
                styles.exerciseChip,
                {
                  backgroundColor: i === currentExerciseIndex ? colors.primarySoft : colors.surface,
                  borderColor: i === currentExerciseIndex ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: fonts.medium,
                  fontSize: 13,
                  color: i === currentExerciseIndex ? colors.primary : colors.textSecondary,
                }}
              >
                {e.name} {e.sets.length > 0 ? `· ${e.sets.length}` : ""}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 220 }}>
          {/* Exercise header */}
          <Animated.View entering={FadeIn} key={exercise.name}>
            <Text style={[styles.exerciseName, { color: colors.text }, giant && { fontSize: 34 }]}>
              {exercise.name}
            </Text>
            <View style={styles.tagRow}>
              {muscles.map((m) => (
                <View key={m} style={[styles.tag, { backgroundColor: colors.elevated }]}>
                  <Text style={[styles.tagText, { color: colors.textSecondary }]}>{m}</Text>
                </View>
              ))}
              {exercise.targetSets && (
                <View style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.tagText, { color: colors.primary }]}>
                    target {exercise.targetSets}×{exercise.targetReps}
                  </Text>
                </View>
              )}
            </View>

            {lastTime && (
              <Text style={[styles.lastTime, { color: colors.textSecondary }]}>
                Last time: {lastTime}
              </Text>
            )}

            {overload === "beat" && (
              <Animated.View
                entering={FadeInDown.springify()}
                style={[styles.overloadBadge, { backgroundColor: "rgba(0,229,160,0.14)" }]}
              >
                <Ionicons name="trending-up" size={16} color={colors.success} />
                <Text style={[styles.overloadText, { color: colors.success }]}>
                  Progressive overload — you beat last session!
                </Text>
              </Animated.View>
            )}
            {overload === "matched" && (
              <Text style={[styles.nudge, { color: colors.textSecondary }]}>
                Matched last session. One more rep makes it progress 🎯
              </Text>
            )}
            {overload === "behind" && (
              <Text style={[styles.nudge, { color: colors.textSecondary }]}>
                A bit under last time — fatigue is data, not failure.
              </Text>
            )}
          </Animated.View>

          {/* Set logger */}
          <View style={styles.loggerRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                WEIGHT ({units === "metric" ? "KG" : "LB"})
              </Text>
              <TextInput
                value={weightInput}
                onChangeText={setWeightInput}
                keyboardType="decimal-pad"
                placeholder={lastBest ? `${Math.round(lastBest.weightKg)}` : "0"}
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel="Weight"
                style={[
                  styles.bigInput,
                  { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                  giant && { fontSize: 36, height: 84 },
                ]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>REPS</Text>
              <TextInput
                value={repsInput}
                onChangeText={setRepsInput}
                keyboardType="number-pad"
                placeholder={lastBest ? `${lastBest.reps}` : "0"}
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel="Reps"
                style={[
                  styles.bigInput,
                  { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                  giant && { fontSize: 36, height: 84 },
                ]}
              />
            </View>
          </View>

          <Button label="Log Set" onPress={onLogSet} style={{ marginTop: 12 }} />

          {/* RPE prompt after each set */}
          {rpePromptSetId != null && (
            <Animated.View entering={FadeInDown.springify()} style={styles.rpeRow}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                HOW HARD WAS THAT? (RPE)
              </Text>
              <View style={styles.rpeChips}>
                {[6, 7, 8, 9, 10].map((r) => (
                  <Pressable
                    key={r}
                    accessibilityRole="button"
                    accessibilityLabel={`RPE ${r}`}
                    onPress={() => {
                      haptic.select();
                      setRpe(currentExerciseIndex, rpePromptSetId, r);
                      setRpePromptSetId(null);
                    }}
                    style={[styles.rpeChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <Text style={{ fontFamily: fonts.mono, fontSize: 16, color: colors.text }}>{r}</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          )}

          {/* Logged sets — swipe left to delete */}
          <View style={styles.setList}>
            {exercise.sets.map((s, i) => (
              <SetRow
                key={s.id}
                set={s}
                index={i}
                units={units}
                onDelete={() => removeSet(currentExerciseIndex, s.id)}
              />
            ))}
          </View>
        </ScrollView>

        {/* Bottom bar */}
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <Button
            label="Add Exercise"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            onPress={() => router.push("/workout/exercise-picker")}
          />
          <Button label="Finish Workout" size="md" style={{ flex: 1 }} onPress={onFinish} />
        </View>

        {/* Rest timer slides up after each set */}
        {restEndsAt != null && (
          <RestTimer
            endsAt={restEndsAt}
            duration={restDuration}
            onAddTime={(s) => startRest((restEndsAt - Date.now()) / 1000 + s)}
            onSkip={clearRest}
            onDone={clearRest}
          />
        )}

        <Confetti trigger={confetti} />
      </View>
    </KeyboardAvoidingView>
  );
}

function SessionTopBar({ name, onClose }: { name: string; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Discard workout"
        onPress={onClose}
        style={styles.topBtn}
      >
        <Ionicons name="close" size={24} color={colors.textSecondary} />
      </Pressable>
      <Text style={[styles.topTitle, { color: colors.text }]}>{name}</Text>
      <View style={styles.topBtn} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  topBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  topTitle: { fontFamily: fonts.heading, fontSize: 16 },
  exerciseChips: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  exerciseChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseName: { fontFamily: fonts.heading, fontSize: 26, marginTop: 8 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontFamily: fonts.medium, fontSize: 11 },
  lastTime: { fontFamily: fonts.mono, fontSize: 13, marginTop: 10 },
  overloadBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  overloadText: { fontFamily: fonts.medium, fontSize: 13 },
  nudge: { fontFamily: fonts.body, fontSize: 13, marginTop: 10 },
  loggerRow: { flexDirection: "row", gap: 12, marginTop: 18 },
  inputLabel: { fontFamily: fonts.heading, fontSize: 10, letterSpacing: 1.2 },
  bigInput: {
    height: 64,
    borderRadius: 16,
    borderWidth: 1,
    textAlign: "center",
    fontFamily: fonts.mono,
    fontSize: 26,
  },
  rpeRow: { marginTop: 16, gap: 8 },
  rpeChips: { flexDirection: "row", gap: 8 },
  rpeChip: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  setList: { marginTop: 18, gap: 8 },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  emptyWrap: { flex: 1, justifyContent: "center", paddingHorizontal: 24, gap: 12 },
  emptyTitle: { fontFamily: fonts.heading, fontSize: 22, textAlign: "center" },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, textAlign: "center", lineHeight: 20 },
});
