export interface ThemeColors {
  bg: string;
  surface: string;
  elevated: string;
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  danger: string;
  text: string;
  textSecondary: string;
  border: string;
  /** Soft tint of primary for glows / selected states */
  primarySoft: string;
}

export const forgeDark: ThemeColors = {
  bg: "#0A0A0F",
  surface: "#13131A",
  elevated: "#1C1C26",
  primary: "#6C63FF",
  secondary: "#FF6B35",
  success: "#00E5A0",
  warning: "#FFB020",
  danger: "#FF4D6D",
  text: "#F0F0FF",
  textSecondary: "#8888AA",
  border: "#2A2A3A",
  primarySoft: "rgba(108, 99, 255, 0.16)",
};

export const forgeLight: ThemeColors = {
  bg: "#F5F5FA",
  surface: "#FFFFFF",
  elevated: "#EEEEF8",
  primary: "#5B52E8",
  secondary: "#FF6B35",
  success: "#00C47A",
  warning: "#E8920A",
  danger: "#E0315B",
  text: "#0D0D1A",
  textSecondary: "#6B6B88",
  border: "#E0E0EE",
  primarySoft: "rgba(91, 82, 232, 0.12)",
};

export const fonts = {
  heading: "Inter_700Bold",
  body: "Inter_400Regular",
  medium: "Inter_500Medium",
  mono: "SpaceMono_400Regular",
} as const;
