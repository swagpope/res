export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "core";

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "bodyweight"
  | "other";

export interface Exercise {
  name: string;
  muscles: MuscleGroup[];
  equipment: Equipment;
}

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "chest", "back", "shoulders", "biceps", "triceps",
  "quads", "hamstrings", "glutes", "calves", "core",
];

export const EXERCISES: Exercise[] = [
  { name: "Barbell Bench Press", muscles: ["chest", "triceps", "shoulders"], equipment: "barbell" },
  { name: "Incline Dumbbell Press", muscles: ["chest", "shoulders"], equipment: "dumbbell" },
  { name: "Cable Fly", muscles: ["chest"], equipment: "cable" },
  { name: "Push-Up", muscles: ["chest", "triceps"], equipment: "bodyweight" },
  { name: "Diamond Push-Up", muscles: ["triceps", "chest"], equipment: "bodyweight" },
  { name: "Dip (Chairs)", muscles: ["chest", "triceps"], equipment: "bodyweight" },
  { name: "Chest Press Machine", muscles: ["chest", "triceps"], equipment: "machine" },
  { name: "Deadlift", muscles: ["back", "hamstrings", "glutes"], equipment: "barbell" },
  { name: "Romanian Deadlift", muscles: ["hamstrings", "glutes", "back"], equipment: "barbell" },
  { name: "Lat Pulldown", muscles: ["back", "biceps"], equipment: "cable" },
  { name: "Pull-Up", muscles: ["back", "biceps"], equipment: "bodyweight" },
  { name: "Seated Cable Row", muscles: ["back", "biceps"], equipment: "cable" },
  { name: "Bent-Over Row", muscles: ["back", "biceps"], equipment: "barbell" },
  { name: "Inverted Row", muscles: ["back", "biceps"], equipment: "bodyweight" },
  { name: "Face Pull", muscles: ["shoulders", "back"], equipment: "cable" },
  { name: "Superman Hold", muscles: ["back", "glutes"], equipment: "bodyweight" },
  { name: "Overhead Press", muscles: ["shoulders", "triceps"], equipment: "barbell" },
  { name: "Lateral Raise", muscles: ["shoulders"], equipment: "dumbbell" },
  { name: "Pike Push-Up", muscles: ["shoulders", "triceps"], equipment: "bodyweight" },
  { name: "Shoulder Press Machine", muscles: ["shoulders", "triceps"], equipment: "machine" },
  { name: "Barbell Curl", muscles: ["biceps"], equipment: "barbell" },
  { name: "Dumbbell Curl", muscles: ["biceps"], equipment: "dumbbell" },
  { name: "Hammer Curl", muscles: ["biceps"], equipment: "dumbbell" },
  { name: "Towel Curl", muscles: ["biceps"], equipment: "bodyweight" },
  { name: "Triceps Pushdown", muscles: ["triceps"], equipment: "cable" },
  { name: "Skull Crusher", muscles: ["triceps"], equipment: "barbell" },
  { name: "Overhead Triceps Extension", muscles: ["triceps"], equipment: "dumbbell" },
  { name: "Barbell Back Squat", muscles: ["quads", "glutes", "core"], equipment: "barbell" },
  { name: "Front Squat", muscles: ["quads", "core"], equipment: "barbell" },
  { name: "Leg Press", muscles: ["quads", "glutes"], equipment: "machine" },
  { name: "Leg Extension", muscles: ["quads"], equipment: "machine" },
  { name: "Air Squat", muscles: ["quads", "glutes"], equipment: "bodyweight" },
  { name: "Bulgarian Split Squat", muscles: ["quads", "glutes"], equipment: "dumbbell" },
  { name: "Walking Lunge", muscles: ["quads", "glutes"], equipment: "bodyweight" },
  { name: "Leg Curl", muscles: ["hamstrings"], equipment: "machine" },
  { name: "Good Morning", muscles: ["hamstrings", "back"], equipment: "barbell" },
  { name: "Hip Thrust", muscles: ["glutes", "hamstrings"], equipment: "barbell" },
  { name: "Glute Bridge", muscles: ["glutes", "hamstrings"], equipment: "bodyweight" },
  { name: "Standing Calf Raise", muscles: ["calves"], equipment: "machine" },
  { name: "Single-Leg Calf Raise", muscles: ["calves"], equipment: "bodyweight" },
  { name: "Plank", muscles: ["core"], equipment: "bodyweight" },
  { name: "Hanging Leg Raise", muscles: ["core"], equipment: "bodyweight" },
  { name: "Cable Crunch", muscles: ["core"], equipment: "cable" },
  { name: "Russian Twist", muscles: ["core"], equipment: "bodyweight" },
  { name: "Burpee", muscles: ["quads", "chest", "core"], equipment: "bodyweight" },
];

export function findExercise(name: string): Exercise | undefined {
  return EXERCISES.find((e) => e.name === name);
}

/** Muscles trained by an exercise — checks the seed library, defaults to core. */
export function musclesFor(name: string, customMap?: Record<string, MuscleGroup[]>): MuscleGroup[] {
  const found = findExercise(name);
  if (found) return found.muscles;
  if (customMap?.[name]) return customMap[name];
  return [];
}
