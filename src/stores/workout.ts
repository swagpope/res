import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mmkvStorage } from "./storage";
import {
  createWorkout,
  deleteSet as dbDeleteSet,
  discardWorkout,
  finishWorkout as dbFinishWorkout,
  getLastSessionSets,
  insertSet,
  recordPossiblePR,
  updateSetRpe,
} from "@/lib/db";
import { useUserStore } from "./user";
import { XP } from "@/lib/xp";
import type { PlannedDay } from "@/lib/plan";

export interface LoggedSet {
  id: number; // SQLite row id — already persisted the moment it exists
  weightKg: number;
  reps: number;
  rpe: number | null;
  isPr: boolean;
}

export interface ActiveExercise {
  name: string;
  targetSets?: number;
  targetReps?: string;
  sets: LoggedSet[];
}

interface WorkoutState {
  /** Non-null while a session is live. Persisted so a crash never loses it. */
  workoutId: number | null;
  workoutName: string;
  startedAt: number | null;
  exercises: ActiveExercise[];
  currentExerciseIndex: number;
  restEndsAt: number | null;
  restDuration: number;
  startWorkout: (plan?: PlannedDay | null) => void;
  addExercise: (name: string, targetSets?: number, targetReps?: string) => void;
  selectExercise: (index: number) => void;
  /** Writes the set to SQLite immediately. Returns whether it was a PR. */
  logSet: (weightKg: number, reps: number) => { isPr: boolean };
  setRpe: (exerciseIndex: number, setId: number, rpe: number) => void;
  removeSet: (exerciseIndex: number, setId: number) => void;
  startRest: (seconds: number) => void;
  clearRest: () => void;
  /** Finishes the session; returns summary for the celebration screen. */
  finish: () => { volume: number; sets: number; prs: number; leveledUp: boolean };
  cancel: () => void;
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      workoutId: null,
      workoutName: "",
      startedAt: null,
      exercises: [],
      currentExerciseIndex: 0,
      restEndsAt: null,
      restDuration: 90,

      startWorkout: (plan) => {
        const name = plan?.name ?? "Custom Workout";
        const workoutId = createWorkout(name);
        set({
          workoutId,
          workoutName: name,
          startedAt: Date.now(),
          currentExerciseIndex: 0,
          restEndsAt: null,
          exercises: (plan?.exercises ?? []).map((e) => ({
            name: e.name,
            targetSets: e.sets,
            targetReps: e.reps,
            sets: [],
          })),
        });
      },

      addExercise: (name, targetSets, targetReps) => {
        const { exercises } = get();
        if (exercises.some((e) => e.name === name)) return;
        set({
          exercises: [...exercises, { name, targetSets, targetReps, sets: [] }],
          currentExerciseIndex: exercises.length,
        });
      },

      selectExercise: (index) => set({ currentExerciseIndex: index }),

      logSet: (weightKg, reps) => {
        const { workoutId, exercises, currentExerciseIndex } = get();
        if (workoutId == null) return { isPr: false };
        const exercise = exercises[currentExerciseIndex];
        if (!exercise) return { isPr: false };
        const id = insertSet({ workoutId, exercise: exercise.name, weightKg, reps });
        const isPr = weightKg > 0 && recordPossiblePR(exercise.name, weightKg, reps);
        const next = exercises.map((e, i) =>
          i === currentExerciseIndex
            ? { ...e, sets: [...e.sets, { id, weightKg, reps, rpe: null, isPr }] }
            : e,
        );
        set({ exercises: next });
        const user = useUserStore.getState();
        user.addXp(XP.logSet + (isPr ? XP.hitPR : 0));
        user.touchStreak();
        return { isPr };
      },

      setRpe: (exerciseIndex, setId, rpe) => {
        updateSetRpe(setId, rpe);
        set({
          exercises: get().exercises.map((e, i) =>
            i === exerciseIndex
              ? { ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, rpe } : s)) }
              : e,
          ),
        });
      },

      removeSet: (exerciseIndex, setId) => {
        dbDeleteSet(setId);
        set({
          exercises: get().exercises.map((e, i) =>
            i === exerciseIndex ? { ...e, sets: e.sets.filter((s) => s.id !== setId) } : e,
          ),
        });
      },

      startRest: (seconds) =>
        set({ restEndsAt: Date.now() + seconds * 1000, restDuration: seconds }),
      clearRest: () => set({ restEndsAt: null }),

      finish: () => {
        const { workoutId, exercises } = get();
        let volume = 0;
        let sets = 0;
        let prs = 0;
        for (const e of exercises) {
          for (const s of e.sets) {
            volume += s.weightKg * s.reps;
            sets += 1;
            if (s.isPr) prs += 1;
          }
        }
        if (workoutId != null) {
          if (sets > 0) dbFinishWorkout(workoutId);
          else discardWorkout(workoutId);
        }
        const leveledUp = sets > 0 ? useUserStore.getState().addXp(XP.finishWorkout) : false;
        set({ workoutId: null, startedAt: null, exercises: [], restEndsAt: null });
        return { volume, sets, prs, leveledUp };
      },

      cancel: () => {
        const { workoutId } = get();
        if (workoutId != null) discardWorkout(workoutId);
        set({ workoutId: null, startedAt: null, exercises: [], restEndsAt: null });
      },
    }),
    { name: "forge-active-workout", storage: createJSONStorage(() => mmkvStorage) },
  ),
);

/** Reference row: "Last time: 80kg × 8" */
export function lastSessionSummary(exercise: string): string | null {
  const sets = getLastSessionSets(exercise);
  if (sets.length === 0) return null;
  const best = sets.reduce((a, b) => (b.weight_kg * b.reps > a.weight_kg * a.reps ? b : a));
  return `${best.weight_kg}kg × ${best.reps}`;
}

export function lastSessionBest(exercise: string): { weightKg: number; reps: number } | null {
  const sets = getLastSessionSets(exercise);
  if (sets.length === 0) return null;
  const best = sets.reduce((a, b) => (b.weight_kg * b.reps > a.weight_kg * a.reps ? b : a));
  return { weightKg: best.weight_kg, reps: best.reps };
}
