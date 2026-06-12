import React, { createContext, useContext, useMemo } from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";
import { colorScheme as nwColorScheme } from "nativewind";
import { forgeDark, forgeLight, ThemeColors } from "./colors";
import { useSettingsStore, ThemeMode } from "@/stores/settings";

interface ThemeValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeValue>({
  colors: forgeDark,
  isDark: true,
  mode: "system",
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useSystemColorScheme();
  const mode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);

  const isDark = mode === "system" ? system !== "light" : mode === "dark";

  const value = useMemo<ThemeValue>(
    () => ({
      colors: isDark ? forgeDark : forgeLight,
      isDark,
      mode,
      setMode: (m: ThemeMode) => {
        setThemeMode(m);
        nwColorScheme.set(m);
      },
    }),
    [isDark, mode, setThemeMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
