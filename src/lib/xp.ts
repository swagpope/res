export interface LevelDef {
  name: string;
  emoji: string;
  minXp: number;
}

export const LEVELS: LevelDef[] = [
  { name: "Recruit", emoji: "🌱", minXp: 0 },
  { name: "Intermediate", emoji: "⚡", minXp: 750 },
  { name: "Advanced", emoji: "🔥", minXp: 2500 },
  { name: "Elite", emoji: "💎", minXp: 7000 },
  { name: "Legend", emoji: "👑", minXp: 18000 },
];

export const XP = {
  logMeal: 10,
  logWater: 2,
  logSet: 5,
  finishWorkout: 60,
  hitPR: 100,
  logMetric: 15,
  logSupplement: 5,
  chatWithCoach: 5,
} as const;

export function levelForXp(xp: number): { level: LevelDef; index: number } {
  let index = 0;
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXp) {
      index = i;
      break;
    }
  }
  return { level: LEVELS[index], index };
}

/** Progress (0-1) towards the next level. 1 when at max level. */
export function levelProgress(xp: number): number {
  const { index } = levelForXp(xp);
  if (index === LEVELS.length - 1) return 1;
  const cur = LEVELS[index].minXp;
  const next = LEVELS[index + 1].minXp;
  return (xp - cur) / (next - cur);
}

export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  target: number;
}

export const BADGES: BadgeDef[] = [
  { id: "first-workout", name: "First Forge", emoji: "🔨", description: "Finish your first workout", target: 1 },
  { id: "ten-workouts", name: "Regular", emoji: "📅", description: "Finish 10 workouts", target: 10 },
  { id: "fifty-workouts", name: "Machine", emoji: "⚙️", description: "Finish 50 workouts", target: 50 },
  { id: "first-pr", name: "Record Breaker", emoji: "🏆", description: "Hit your first PR", target: 1 },
  { id: "ten-prs", name: "PR Hunter", emoji: "🎯", description: "Hit 10 PRs", target: 10 },
  { id: "week-streak", name: "On Fire", emoji: "🔥", description: "7 day streak", target: 7 },
  { id: "month-streak", name: "Unstoppable", emoji: "🌋", description: "30 day streak", target: 30 },
  { id: "hundred-meals", name: "Fuel Master", emoji: "🍽️", description: "Log 100 meals", target: 100 },
  { id: "ton-club", name: "Ton Club", emoji: "🐘", description: "Lift 1,000 kg total volume in one workout", target: 1 },
  { id: "hydrated", name: "Hydro Homie", emoji: "💧", description: "Hit 2L of water in a day", target: 1 },
];

export interface BadgeProgressInput {
  workouts: number;
  prs: number;
  bestStreak: number;
  meals: number;
  bestWorkoutVolume: number;
  bestWaterDay: number;
}

export function badgeProgress(id: string, s: BadgeProgressInput): number {
  switch (id) {
    case "first-workout":
    case "ten-workouts":
    case "fifty-workouts":
      return s.workouts;
    case "first-pr":
    case "ten-prs":
      return s.prs;
    case "week-streak":
    case "month-streak":
      return s.bestStreak;
    case "hundred-meals":
      return s.meals;
    case "ton-club":
      return s.bestWorkoutVolume >= 1000 ? 1 : 0;
    case "hydrated":
      return s.bestWaterDay >= 2000 ? 1 : 0;
    default:
      return 0;
  }
}
