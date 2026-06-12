/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Forge Dark
        "forge-bg": "#0A0A0F",
        "forge-surface": "#13131A",
        "forge-elevated": "#1C1C26",
        "forge-primary": "#6C63FF",
        "forge-secondary": "#FF6B35",
        "forge-success": "#00E5A0",
        "forge-text": "#F0F0FF",
        "forge-text2": "#8888AA",
        "forge-border": "#2A2A3A",
        // Forge Light
        "forge-bg-light": "#F5F5FA",
        "forge-surface-light": "#FFFFFF",
        "forge-elevated-light": "#EEEEF8",
        "forge-primary-light": "#5B52E8",
        "forge-success-light": "#00C47A",
        "forge-text-light": "#0D0D1A",
        "forge-text2-light": "#6B6B88",
        "forge-border-light": "#E0E0EE",
      },
      fontFamily: {
        heading: ["Inter_700Bold"],
        body: ["Inter_400Regular"],
        medium: ["Inter_500Medium"],
        mono: ["SpaceMono_400Regular"],
      },
    },
  },
  plugins: [],
};
