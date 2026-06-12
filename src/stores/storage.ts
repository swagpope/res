import { MMKV } from "react-native-mmkv";
import type { StateStorage } from "zustand/middleware";

export const mmkv = new MMKV({ id: "forge" });

/** Zustand persist adapter backed by MMKV — synchronous and fast. */
export const mmkvStorage: StateStorage = {
  setItem: (name, value) => mmkv.set(name, value),
  getItem: (name) => mmkv.getString(name) ?? null,
  removeItem: (name) => mmkv.delete(name),
};
