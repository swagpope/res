import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mmkvStorage } from "./storage";
import type { Units } from "@/lib/format";

export type ThemeMode = "system" | "light" | "dark";

interface NotificationPrefs {
  restTimer: boolean;
  dailyCoach: boolean;
  buddyNudges: boolean;
  streakWarnings: boolean;
}

interface SettingsState {
  themeMode: ThemeMode;
  units: Units;
  gymMode: boolean;
  healthConnected: boolean;
  notifications: NotificationPrefs;
  setThemeMode: (m: ThemeMode) => void;
  setUnits: (u: Units) => void;
  setGymMode: (v: boolean) => void;
  setHealthConnected: (v: boolean) => void;
  setNotification: (key: keyof NotificationPrefs, value: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: "system",
      units: "metric",
      gymMode: false,
      healthConnected: false,
      notifications: {
        restTimer: true,
        dailyCoach: true,
        buddyNudges: true,
        streakWarnings: true,
      },
      setThemeMode: (themeMode) => set({ themeMode }),
      setUnits: (units) => set({ units }),
      setGymMode: (gymMode) => set({ gymMode }),
      setHealthConnected: (healthConnected) => set({ healthConnected }),
      setNotification: (key, value) =>
        set((s) => ({ notifications: { ...s.notifications, [key]: value } })),
    }),
    { name: "forge-settings", storage: createJSONStorage(() => mmkvStorage) },
  ),
);
