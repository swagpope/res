import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mmkvStorage } from "./storage";
import {
  CoachContext,
  fallbackCoachReply,
  fallbackMorningMessage,
  generateMorningMessage,
  sendCoachMessage,
} from "@/lib/ai/coach";
import { hasApiKey } from "@/lib/ai/client";
import { isoDate } from "@/lib/format";
import { useUserStore } from "./user";
import { useNutritionStore } from "./nutrition";
import { getPRs, getWeeklyTotals } from "@/lib/db";
import { levelForXp, XP } from "@/lib/xp";
import { todaysPlannedDay } from "@/lib/plan";

export interface CoachMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  /** Optional deep-link card rendered inline in the chat. */
  card?: { label: string; route: string };
}

interface CoachState {
  messages: CoachMessage[];
  isTyping: boolean;
  unread: number;
  lastMorningDate: string | null;
  send: (text: string) => Promise<void>;
  ensureMorningMessage: () => Promise<void>;
  markRead: () => void;
  clear: () => void;
}

function buildContext(): CoachContext {
  const user = useUserStore.getState();
  const nutrition = useNutritionStore.getState();
  const totals = nutrition.totals();
  const weekly = getWeeklyTotals();
  const prs = getPRs().slice(0, 5);
  const planned = todaysPlannedDay(user.plan);
  return {
    name: user.profile?.name ?? "athlete",
    goal: user.profile?.goal ?? "general",
    experience: user.profile?.experience ?? "beginner",
    trainingDays: user.profile?.trainingDays ?? 3,
    streak: user.streak,
    level: levelForXp(user.xp).level.name,
    todayCalories: totals.calories,
    calorieTarget: user.targets?.calories ?? 2200,
    todayProtein: totals.protein,
    proteinTarget: user.targets?.protein ?? 140,
    weeklyWorkouts: weekly.workouts,
    recentPRs: prs.map((p) => `${p.exercise} ${p.weight_kg}kg×${p.reps}`),
    todaysPlannedWorkout: planned ? `${planned.name} (${planned.focus})` : null,
  };
}

let counter = 0;
const newId = () => `${Date.now()}-${counter++}`;

export const useCoachStore = create<CoachState>()(
  persist(
    (set, get) => ({
      messages: [],
      isTyping: false,
      unread: 0,
      lastMorningDate: null,

      send: async (text) => {
        const userMsg: CoachMessage = {
          id: newId(),
          role: "user",
          content: text,
          createdAt: Date.now(),
        };
        const history = get().messages;
        set({ messages: [...history, userMsg].slice(-60), isTyping: true });
        useUserStore.getState().addXp(XP.chatWithCoach);

        let reply: string;
        try {
          reply = await sendCoachMessage(
            history.map((m) => ({ role: m.role, content: m.content })),
            text,
            buildContext(),
          );
        } catch {
          reply = fallbackCoachReply();
        }
        set({
          isTyping: false,
          messages: [
            ...get().messages,
            { id: newId(), role: "assistant" as const, content: reply, createdAt: Date.now() },
          ].slice(-60),
        });
      },

      ensureMorningMessage: async () => {
        const today = isoDate();
        if (get().lastMorningDate === today) return;
        set({ lastMorningDate: today });
        const ctx = buildContext();
        let content: string;
        if (hasApiKey()) {
          try {
            content = await generateMorningMessage(ctx);
          } catch {
            content = fallbackMorningMessage(ctx);
          }
        } else {
          content = fallbackMorningMessage(ctx);
        }
        const card = ctx.todaysPlannedWorkout
          ? { label: "Open today's workout", route: "/(tabs)/liftlog" }
          : { label: "Log a meal", route: "/(tabs)/fuelscan" };
        set({
          messages: [
            ...get().messages,
            { id: newId(), role: "assistant" as const, content, createdAt: Date.now(), card },
          ].slice(-60),
          unread: get().unread + 1,
        });
      },

      markRead: () => set({ unread: 0 }),
      clear: () => set({ messages: [], unread: 0, lastMorningDate: null }),
    }),
    {
      name: "forge-coach",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (s) => ({
        messages: s.messages,
        lastMorningDate: s.lastMorningDate,
        unread: s.unread,
      }),
    },
  ),
);
