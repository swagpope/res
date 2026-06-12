/** Playful equivalences for the weekly report. */
const EQUIVALENTS: { emoji: string; label: string; unitKg: number }[] = [
  { emoji: "🦖", label: "T-Rex", unitKg: 7000 },
  { emoji: "🐘", label: "elephant", unitKg: 5000 },
  { emoji: "🚗", label: "family car", unitKg: 1500 },
  { emoji: "🐎", label: "horse", unitKg: 500 },
  { emoji: "🛵", label: "scooter", unitKg: 110 },
  { emoji: "🐕", label: "labrador", unitKg: 30 },
];

export function volumeFunFact(volumeKg: number): string {
  if (volumeKg <= 0) return "🪶 A featherweight week — next week we forge.";
  for (const eq of EQUIVALENTS) {
    const n = volumeKg / eq.unitKg;
    if (n >= 1) {
      const rounded = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
      return `${eq.emoji} You lifted ${rounded} ${eq.label}${rounded === 1 ? "" : "s"} this week`;
    }
  }
  return `🐕 You lifted ${Math.round(volumeKg)} kg this week — a whole pile of labradors`;
}

export function calorieFunFact(burnedEstimate: number): string {
  if (burnedEstimate <= 0) return "⚡ Log a workout to see what you could power";
  // ~300 Wh per mile for a Tesla; ~1.16 Wh per kcal
  const miles = Math.round(((burnedEstimate * 1.16) / 300) * 10) / 10;
  return `⚡ You burned enough energy to power a Tesla for ${miles} mile${miles === 1 ? "" : "s"}`;
}

export type Trend = "improving" | "plateaued" | "needs-attention";

export function weeklyTrend(thisWeekVolume: number, lastWeekVolume: number): Trend {
  if (lastWeekVolume === 0) return thisWeekVolume > 0 ? "improving" : "needs-attention";
  const ratio = thisWeekVolume / lastWeekVolume;
  if (ratio >= 1.05) return "improving";
  if (ratio >= 0.85) return "plateaued";
  return "needs-attention";
}

export const TREND_COPY: Record<Trend, { emoji: string; label: string; blurb: string }> = {
  improving: { emoji: "📈", label: "Improving", blurb: "Volume is trending up. Keep riding the wave." },
  plateaued: { emoji: "➡️", label: "Steady", blurb: "Holding steady. Consider nudging weight or reps up." },
  "needs-attention": { emoji: "⚠️", label: "Needs attention", blurb: "Volume dipped this week. One great session resets it." },
};
