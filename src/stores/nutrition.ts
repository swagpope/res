import { create } from "zustand";
import {
  addWater as dbAddWater,
  deleteMeal as dbDeleteMeal,
  getMealsForDate,
  getWater,
  insertMeal,
  MealRow,
  MealType,
  toggleFavouriteMeal,
} from "@/lib/db";
import { isoDate } from "@/lib/format";
import { useUserStore } from "./user";
import { XP } from "@/lib/xp";

interface NutritionState {
  date: string;
  meals: MealRow[];
  waterMl: number;
  refresh: () => void;
  logMeal: (meal: {
    mealType: MealType;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    photoUri?: string | null;
  }) => void;
  removeMeal: (id: number) => void;
  setFavourite: (id: number, fav: boolean) => void;
  logWater: (ml: number) => void;
  totals: () => { calories: number; protein: number; carbs: number; fat: number };
}

export const useNutritionStore = create<NutritionState>()((set, get) => ({
  date: isoDate(),
  meals: [],
  waterMl: 0,
  refresh: () => {
    const date = isoDate();
    set({ date, meals: getMealsForDate(date), waterMl: getWater(date) });
  },
  logMeal: (meal) => {
    insertMeal({ ...meal, date: isoDate() });
    useUserStore.getState().addXp(XP.logMeal);
    useUserStore.getState().touchStreak();
    get().refresh();
  },
  removeMeal: (id) => {
    dbDeleteMeal(id);
    get().refresh();
  },
  setFavourite: (id, fav) => {
    toggleFavouriteMeal(id, fav);
    get().refresh();
  },
  logWater: (ml) => {
    dbAddWater(isoDate(), ml);
    if (ml > 0) useUserStore.getState().addXp(XP.logWater);
    get().refresh();
  },
  totals: () => {
    const { meals } = get();
    return meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  },
}));
