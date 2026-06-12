import { create } from "zustand";
import type { EquipmentOption, Experience, Goal, Sex } from "./user";

/** Transient draft accumulated across onboarding steps. Not persisted. */
interface OnboardingDraft {
  name: string;
  photoUri: string | null;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: Sex;
  goal: Goal | null;
  experience: Experience | null;
  equipment: EquipmentOption[];
  trainingDays: number;
  set: (partial: Partial<Omit<OnboardingDraft, "set" | "toggleEquipment">>) => void;
  toggleEquipment: (option: EquipmentOption) => void;
}

export const useOnboardingStore = create<OnboardingDraft>()((set, get) => ({
  name: "",
  photoUri: null,
  age: 28,
  heightCm: 175,
  weightKg: 75,
  sex: "male",
  goal: null,
  experience: null,
  equipment: [],
  trainingDays: 4,
  set: (partial) => set(partial),
  toggleEquipment: (option) => {
    const cur = get().equipment;
    set({
      equipment: cur.includes(option) ? cur.filter((e) => e !== option) : [...cur, option],
    });
  },
}));
