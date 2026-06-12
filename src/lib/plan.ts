import type { UserProfile } from "@/stores/user";

export interface PlannedExercise {
  name: string;
  sets: number;
  reps: string; // e.g. "8-12"
}

export interface PlannedDay {
  /** 0 = Monday ... 6 = Sunday */
  weekday: number;
  name: string;
  focus: string;
  exercises: PlannedExercise[];
}

export interface WorkoutPlan {
  days: PlannedDay[];
}

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
}

/** Mifflin-St Jeor with a goal adjustment — runs fully offline. */
export function computeNutritionTargets(p: UserProfile): NutritionTargets {
  const bmr =
    10 * p.weightKg +
    6.25 * p.heightCm -
    5 * p.age +
    (p.sex === "male" ? 5 : -161);
  const activity = 1.35 + p.trainingDays * 0.05;
  let calories = bmr * activity;
  if (p.goal === "lose-fat") calories -= 450;
  if (p.goal === "build-muscle") calories += 280;
  calories = Math.round(calories / 10) * 10;

  const protein = Math.round(p.weightKg * (p.goal === "build-muscle" ? 2.0 : 1.8));
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  return { calories, protein, carbs, fat, waterMl: 2500 };
}

const GYM = {
  push: [
    { name: "Barbell Bench Press", sets: 4, reps: "6-10" },
    { name: "Overhead Press", sets: 3, reps: "8-12" },
    { name: "Incline Dumbbell Press", sets: 3, reps: "8-12" },
    { name: "Cable Fly", sets: 3, reps: "12-15" },
    { name: "Triceps Pushdown", sets: 3, reps: "10-15" },
  ],
  pull: [
    { name: "Deadlift", sets: 3, reps: "5-8" },
    { name: "Lat Pulldown", sets: 4, reps: "8-12" },
    { name: "Seated Cable Row", sets: 3, reps: "8-12" },
    { name: "Face Pull", sets: 3, reps: "12-15" },
    { name: "Barbell Curl", sets: 3, reps: "10-12" },
  ],
  legs: [
    { name: "Barbell Back Squat", sets: 4, reps: "6-10" },
    { name: "Romanian Deadlift", sets: 3, reps: "8-12" },
    { name: "Leg Press", sets: 3, reps: "10-12" },
    { name: "Leg Curl", sets: 3, reps: "10-15" },
    { name: "Standing Calf Raise", sets: 4, reps: "12-15" },
  ],
  full: [
    { name: "Barbell Back Squat", sets: 3, reps: "6-10" },
    { name: "Barbell Bench Press", sets: 3, reps: "6-10" },
    { name: "Bent-Over Row", sets: 3, reps: "8-12" },
    { name: "Overhead Press", sets: 3, reps: "8-12" },
    { name: "Plank", sets: 3, reps: "45s" },
  ],
};

const HOME = {
  push: [
    { name: "Push-Up", sets: 4, reps: "10-20" },
    { name: "Pike Push-Up", sets: 3, reps: "8-12" },
    { name: "Dip (Chairs)", sets: 3, reps: "8-15" },
    { name: "Diamond Push-Up", sets: 3, reps: "8-15" },
  ],
  pull: [
    { name: "Pull-Up", sets: 4, reps: "5-10" },
    { name: "Inverted Row", sets: 3, reps: "8-15" },
    { name: "Superman Hold", sets: 3, reps: "30s" },
    { name: "Towel Curl", sets: 3, reps: "12-15" },
  ],
  legs: [
    { name: "Bulgarian Split Squat", sets: 4, reps: "8-12" },
    { name: "Glute Bridge", sets: 3, reps: "12-20" },
    { name: "Walking Lunge", sets: 3, reps: "10-12" },
    { name: "Single-Leg Calf Raise", sets: 4, reps: "12-20" },
  ],
  full: [
    { name: "Burpee", sets: 3, reps: "10-15" },
    { name: "Push-Up", sets: 3, reps: "10-20" },
    { name: "Air Squat", sets: 3, reps: "15-25" },
    { name: "Plank", sets: 3, reps: "45s" },
  ],
};

/**
 * Deterministic local plan builder — instant, offline, no API needed.
 * The AI coach can adjust it conversationally later.
 */
export function generatePlan(p: UserProfile): WorkoutPlan {
  const lib = p.equipment.includes("no-equipment") && !p.equipment.includes("commercial-gym")
    ? HOME
    : GYM;
  const days: PlannedDay[] = [];
  const n = Math.min(7, Math.max(1, p.trainingDays));

  // Spread training days across the week starting Monday.
  const spread: number[][] = [
    [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6],
  ];
  const weekdays = spread[n - 1];

  const rotation: { name: string; focus: string; ex: PlannedExercise[] }[] =
    n <= 2
      ? [{ name: "Full Body", focus: "full body", ex: lib.full }]
      : [
          { name: "Push Day", focus: "chest · shoulders · triceps", ex: lib.push },
          { name: "Pull Day", focus: "back · biceps", ex: lib.pull },
          { name: "Leg Day", focus: "quads · hamstrings · glutes", ex: lib.legs },
        ];

  weekdays.forEach((weekday, i) => {
    const r = rotation[i % rotation.length];
    days.push({ weekday, name: r.name, focus: r.focus, exercises: r.ex });
  });
  return { days };
}

/** Today's planned day, if any. JS getDay(): 0=Sun → our 0=Mon. */
export function todaysPlannedDay(plan: WorkoutPlan | null): PlannedDay | null {
  if (!plan) return null;
  const jsDay = new Date().getDay();
  const weekday = jsDay === 0 ? 6 : jsDay - 1;
  return plan.days.find((d) => d.weekday === weekday) ?? null;
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
