import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mmkvStorage } from "./storage";
import { levelForXp } from "@/lib/xp";
import { isoDate } from "@/lib/format";
import type { NutritionTargets, WorkoutPlan } from "@/lib/plan";

export type Goal = "lose-fat" | "build-muscle" | "endurance" | "general";
export type Experience = "beginner" | "intermediate" | "advanced";
export type EquipmentOption = "home-gym" | "commercial-gym" | "no-equipment";
export type Sex = "male" | "female";

export interface UserProfile {
  name: string;
  photoUri: string | null;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: Sex;
  goal: Goal;
  experience: Experience;
  equipment: EquipmentOption[];
  trainingDays: number;
}

interface UserState {
  onboarded: boolean;
  profile: UserProfile | null;
  targets: NutritionTargets | null;
  plan: WorkoutPlan | null;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  buddyCode: string;
  completeOnboarding: (profile: UserProfile, targets: NutritionTargets, plan: WorkoutPlan) => void;
  /** Adds XP; returns true when the user levels up. */
  addXp: (amount: number) => boolean;
  /** Marks today as active; maintains the streak counter. */
  touchStreak: () => void;
  setPlan: (plan: WorkoutPlan) => void;
  resetAll: () => void;
}

function makeBuddyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "FORGE-";
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      onboarded: false,
      profile: null,
      targets: null,
      plan: null,
      xp: 0,
      streak: 0,
      bestStreak: 0,
      lastActiveDate: null,
      buddyCode: makeBuddyCode(),
      completeOnboarding: (profile, targets, plan) =>
        set({ onboarded: true, profile, targets, plan }),
      addXp: (amount) => {
        const before = levelForXp(get().xp).index;
        const xp = get().xp + amount;
        set({ xp });
        return levelForXp(xp).index > before;
      },
      touchStreak: () => {
        const today = isoDate();
        const { lastActiveDate, streak, bestStreak } = get();
        if (lastActiveDate === today) return;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const next = lastActiveDate === isoDate(yesterday) ? streak + 1 : 1;
        set({
          streak: next,
          bestStreak: Math.max(bestStreak, next),
          lastActiveDate: today,
        });
      },
      setPlan: (plan) => set({ plan }),
      resetAll: () =>
        set({
          onboarded: false,
          profile: null,
          targets: null,
          plan: null,
          xp: 0,
          streak: 0,
          bestStreak: 0,
          lastActiveDate: null,
        }),
    }),
    { name: "forge-user", storage: createJSONStorage(() => mmkvStorage) },
  ),
);
