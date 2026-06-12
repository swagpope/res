import * as SQLite from "expo-sqlite";
import { isoDate } from "./format";

/**
 * Offline-first storage. Every log writes to SQLite synchronously the moment
 * it happens — the app never holds unsaved data in memory at session end.
 */
const db = SQLite.openDatabaseSync("forge.db");

export function initDb() {
  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      name TEXT NOT NULL,
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      photo_uri TEXT,
      favourite INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);

    CREATE TABLE IF NOT EXISTS water (
      date TEXT PRIMARY KEY,
      ml INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      name TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      finished_at INTEGER,
      total_volume REAL NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);

    CREATE TABLE IF NOT EXISTS sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL,
      exercise TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      reps INTEGER NOT NULL,
      rpe REAL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id)
    );
    CREATE INDEX IF NOT EXISTS idx_sets_workout ON sets(workout_id);
    CREATE INDEX IF NOT EXISTS idx_sets_exercise ON sets(exercise);

    CREATE TABLE IF NOT EXISTS prs (
      exercise TEXT PRIMARY KEY,
      weight_kg REAL NOT NULL,
      reps INTEGER NOT NULL,
      date TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS body_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      metric TEXT NOT NULL,
      value REAL NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_metrics ON body_metrics(metric, date);

    CREATE TABLE IF NOT EXISTS progress_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      uri TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS supplements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS supplement_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplement_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      timing TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (supplement_id) REFERENCES supplements(id)
    );

    CREATE TABLE IF NOT EXISTS custom_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      muscles TEXT NOT NULL,
      equipment TEXT NOT NULL
    );
  `);
}

// ---------- Meals ----------

export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export interface MealRow {
  id: number;
  date: string;
  meal_type: MealType;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photo_uri: string | null;
  favourite: number;
  created_at: number;
}

export function insertMeal(meal: {
  date: string;
  mealType: MealType;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoUri?: string | null;
}): number {
  const res = db.runSync(
    `INSERT INTO meals (date, meal_type, name, calories, protein, carbs, fat, photo_uri, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    meal.date,
    meal.mealType,
    meal.name,
    meal.calories,
    meal.protein,
    meal.carbs,
    meal.fat,
    meal.photoUri ?? null,
    Date.now(),
  );
  return res.lastInsertRowId;
}

export function getMealsForDate(date: string): MealRow[] {
  return db.getAllSync<MealRow>(
    "SELECT * FROM meals WHERE date = ? ORDER BY created_at ASC",
    date,
  );
}

export function deleteMeal(id: number) {
  db.runSync("DELETE FROM meals WHERE id = ?", id);
}

export function toggleFavouriteMeal(id: number, favourite: boolean) {
  db.runSync("UPDATE meals SET favourite = ? WHERE id = ?", favourite ? 1 : 0, id);
}

export function getFavouriteMeals(): MealRow[] {
  return db.getAllSync<MealRow>(
    `SELECT * FROM meals WHERE favourite = 1
     GROUP BY name ORDER BY created_at DESC LIMIT 30`,
  );
}

// ---------- Water ----------

export function getWater(date: string): number {
  const row = db.getFirstSync<{ ml: number }>("SELECT ml FROM water WHERE date = ?", date);
  return row?.ml ?? 0;
}

export function addWater(date: string, ml: number) {
  db.runSync(
    `INSERT INTO water (date, ml) VALUES (?, ?)
     ON CONFLICT(date) DO UPDATE SET ml = MAX(0, ml + excluded.ml)`,
    date,
    ml,
  );
}

// ---------- Workouts & Sets ----------

export interface WorkoutRow {
  id: number;
  date: string;
  name: string;
  started_at: number;
  finished_at: number | null;
  total_volume: number;
}

export interface SetRow {
  id: number;
  workout_id: number;
  exercise: string;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  created_at: number;
}

export function createWorkout(name: string): number {
  const res = db.runSync(
    "INSERT INTO workouts (date, name, started_at) VALUES (?, ?, ?)",
    isoDate(),
    name,
    Date.now(),
  );
  return res.lastInsertRowId;
}

export function insertSet(set: {
  workoutId: number;
  exercise: string;
  weightKg: number;
  reps: number;
  rpe?: number | null;
}): number {
  const res = db.runSync(
    "INSERT INTO sets (workout_id, exercise, weight_kg, reps, rpe, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    set.workoutId,
    set.exercise,
    set.weightKg,
    set.reps,
    set.rpe ?? null,
    Date.now(),
  );
  return res.lastInsertRowId;
}

export function updateSetRpe(setId: number, rpe: number) {
  db.runSync("UPDATE sets SET rpe = ? WHERE id = ?", rpe, setId);
}

export function deleteSet(setId: number) {
  db.runSync("DELETE FROM sets WHERE id = ?", setId);
}

export function finishWorkout(workoutId: number) {
  const vol = db.getFirstSync<{ v: number }>(
    "SELECT COALESCE(SUM(weight_kg * reps), 0) AS v FROM sets WHERE workout_id = ?",
    workoutId,
  );
  db.runSync(
    "UPDATE workouts SET finished_at = ?, total_volume = ? WHERE id = ?",
    Date.now(),
    vol?.v ?? 0,
    workoutId,
  );
}

export function discardWorkout(workoutId: number) {
  db.runSync("DELETE FROM sets WHERE workout_id = ?", workoutId);
  db.runSync("DELETE FROM workouts WHERE id = ?", workoutId);
}

export function getRecentWorkouts(limit = 20): WorkoutRow[] {
  return db.getAllSync<WorkoutRow>(
    "SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY started_at DESC LIMIT ?",
    limit,
  );
}

export function getSetsForWorkout(workoutId: number): SetRow[] {
  return db.getAllSync<SetRow>(
    "SELECT * FROM sets WHERE workout_id = ? ORDER BY created_at ASC",
    workoutId,
  );
}

/** Best sets from the most recent finished workout containing this exercise. */
export function getLastSessionSets(exercise: string): SetRow[] {
  const last = db.getFirstSync<{ workout_id: number }>(
    `SELECT s.workout_id FROM sets s
     JOIN workouts w ON w.id = s.workout_id
     WHERE s.exercise = ? AND w.finished_at IS NOT NULL
     ORDER BY w.started_at DESC LIMIT 1`,
    exercise,
  );
  if (!last) return [];
  return db.getAllSync<SetRow>(
    "SELECT * FROM sets WHERE workout_id = ? AND exercise = ? ORDER BY created_at ASC",
    last.workout_id,
    exercise,
  );
}

export function getWorkoutDates(sinceIso: string): { date: string; count: number }[] {
  return db.getAllSync<{ date: string; count: number }>(
    `SELECT date, COUNT(*) AS count FROM workouts
     WHERE date >= ? AND finished_at IS NOT NULL GROUP BY date`,
    sinceIso,
  );
}

export function getWorkoutsForDate(date: string): WorkoutRow[] {
  return db.getAllSync<WorkoutRow>(
    "SELECT * FROM workouts WHERE date = ? AND finished_at IS NOT NULL",
    date,
  );
}

/** Weekly volume per exercise (kg·reps) for the last 7 days. */
export function getWeeklyExerciseVolume(): { exercise: string; volume: number }[] {
  const since = new Date();
  since.setDate(since.getDate() - 7);
  return db.getAllSync<{ exercise: string; volume: number }>(
    `SELECT s.exercise, SUM(s.weight_kg * s.reps) AS volume FROM sets s
     JOIN workouts w ON w.id = s.workout_id
     WHERE w.date >= ? GROUP BY s.exercise`,
    isoDate(since),
  );
}

export function getWeeklyTotals(): { volume: number; sets: number; workouts: number } {
  const since = new Date();
  since.setDate(since.getDate() - 7);
  const row = db.getFirstSync<{ volume: number; sets: number; workouts: number }>(
    `SELECT COALESCE(SUM(s.weight_kg * s.reps), 0) AS volume,
            COUNT(s.id) AS sets,
            COUNT(DISTINCT w.id) AS workouts
     FROM workouts w LEFT JOIN sets s ON s.workout_id = w.id
     WHERE w.date >= ? AND w.finished_at IS NOT NULL`,
    isoDate(since),
  );
  return row ?? { volume: 0, sets: 0, workouts: 0 };
}

// ---------- PRs ----------

export interface PrRow {
  exercise: string;
  weight_kg: number;
  reps: number;
  date: string;
  updated_at: number;
}

export function getPRs(): PrRow[] {
  return db.getAllSync<PrRow>("SELECT * FROM prs ORDER BY updated_at DESC");
}

export function getPR(exercise: string): PrRow | null {
  return (
    db.getFirstSync<PrRow>("SELECT * FROM prs WHERE exercise = ?", exercise) ?? null
  );
}

/** Returns true if this set is a new PR (by weight, ties broken by reps). */
export function recordPossiblePR(exercise: string, weightKg: number, reps: number): boolean {
  const current = getPR(exercise);
  const isPr =
    !current ||
    weightKg > current.weight_kg ||
    (weightKg === current.weight_kg && reps > current.reps);
  if (isPr) {
    db.runSync(
      `INSERT INTO prs (exercise, weight_kg, reps, date, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(exercise) DO UPDATE SET
         weight_kg = excluded.weight_kg, reps = excluded.reps,
         date = excluded.date, updated_at = excluded.updated_at`,
      exercise,
      weightKg,
      reps,
      isoDate(),
      Date.now(),
    );
  }
  return isPr;
}

export function getExerciseHistory(exercise: string): SetRow[] {
  return db.getAllSync<SetRow>(
    "SELECT * FROM sets WHERE exercise = ? ORDER BY created_at DESC LIMIT 100",
    exercise,
  );
}

// ---------- Body metrics ----------

export type MetricKey = "weight" | "bodyfat" | "chest" | "waist" | "arms" | "thighs";

export interface MetricRow {
  id: number;
  date: string;
  metric: MetricKey;
  value: number;
}

export function insertMetric(metric: MetricKey, value: number, date = isoDate()) {
  db.runSync(
    "INSERT INTO body_metrics (date, metric, value) VALUES (?, ?, ?)",
    date,
    metric,
    value,
  );
}

export function getMetricSeries(metric: MetricKey, limit = 180): MetricRow[] {
  return db
    .getAllSync<MetricRow>(
      "SELECT * FROM body_metrics WHERE metric = ? ORDER BY date DESC, id DESC LIMIT ?",
      metric,
      limit,
    )
    .reverse();
}

export function insertProgressPhoto(uri: string, date = isoDate()) {
  db.runSync("INSERT INTO progress_photos (date, uri) VALUES (?, ?)", date, uri);
}

export function getProgressPhotos(): { id: number; date: string; uri: string }[] {
  return db.getAllSync("SELECT * FROM progress_photos ORDER BY date ASC");
}

// ---------- Supplements ----------

export interface SupplementRow {
  id: number;
  name: string;
}

export function getSupplements(): SupplementRow[] {
  return db.getAllSync<SupplementRow>("SELECT * FROM supplements ORDER BY name");
}

export function addSupplement(name: string) {
  db.runSync("INSERT OR IGNORE INTO supplements (name) VALUES (?)", name.trim());
}

export function removeSupplement(id: number) {
  db.runSync("DELETE FROM supplement_logs WHERE supplement_id = ?", id);
  db.runSync("DELETE FROM supplements WHERE id = ?", id);
}

export type SupplementTiming = "pre" | "intra" | "post" | "other";

export function logSupplement(supplementId: number, timing: SupplementTiming) {
  db.runSync(
    "INSERT INTO supplement_logs (supplement_id, date, timing, created_at) VALUES (?, ?, ?, ?)",
    supplementId,
    isoDate(),
    timing,
    Date.now(),
  );
}

export function getSupplementLogsForDate(
  date: string,
): { supplement_id: number; timing: string }[] {
  return db.getAllSync(
    "SELECT supplement_id, timing FROM supplement_logs WHERE date = ?",
    date,
  );
}

// ---------- Custom exercises ----------

export interface CustomExerciseRow {
  id: number;
  name: string;
  muscles: string; // comma separated
  equipment: string;
}

export function addCustomExercise(name: string, muscles: string[], equipment: string) {
  db.runSync(
    "INSERT OR IGNORE INTO custom_exercises (name, muscles, equipment) VALUES (?, ?, ?)",
    name,
    muscles.join(","),
    equipment,
  );
}

export function getCustomExercises(): CustomExerciseRow[] {
  return db.getAllSync<CustomExerciseRow>("SELECT * FROM custom_exercises ORDER BY name");
}

// ---------- Data management ----------

export function clearAllData() {
  db.execSync(`
    DELETE FROM meals; DELETE FROM water; DELETE FROM sets; DELETE FROM workouts;
    DELETE FROM prs; DELETE FROM body_metrics; DELETE FROM progress_photos;
    DELETE FROM supplement_logs; DELETE FROM supplements; DELETE FROM custom_exercises;
  `);
}

export function exportAllData(): string {
  const dump = {
    exportedAt: new Date().toISOString(),
    meals: db.getAllSync("SELECT * FROM meals"),
    water: db.getAllSync("SELECT * FROM water"),
    workouts: db.getAllSync("SELECT * FROM workouts"),
    sets: db.getAllSync("SELECT * FROM sets"),
    prs: db.getAllSync("SELECT * FROM prs"),
    bodyMetrics: db.getAllSync("SELECT * FROM body_metrics"),
    supplements: db.getAllSync("SELECT * FROM supplements"),
    supplementLogs: db.getAllSync("SELECT * FROM supplement_logs"),
  };
  return JSON.stringify(dump, null, 2);
}
