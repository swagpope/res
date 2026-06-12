export type Units = "metric" | "imperial";

export const KG_PER_LB = 0.45359237;

export function formatWeight(kg: number, units: Units, decimals = 1): string {
  if (units === "imperial") {
    return `${(kg / KG_PER_LB).toFixed(decimals)} lb`;
  }
  return `${kg.toFixed(decimals)} kg`;
}

export function toDisplayWeight(kg: number, units: Units): number {
  return units === "imperial" ? Math.round((kg / KG_PER_LB) * 10) / 10 : kg;
}

export function fromDisplayWeight(value: number, units: Units): number {
  return units === "imperial" ? value * KG_PER_LB : value;
}

export function formatHeight(cm: number, units: Units): string {
  if (units === "imperial") {
    const totalIn = cm / 2.54;
    const ft = Math.floor(totalIn / 12);
    const inches = Math.round(totalIn % 12);
    return `${ft}'${inches}"`;
  }
  return `${Math.round(cm)} cm`;
}

/** YYYY-MM-DD in local time */
export function isoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function friendlyDate(iso: string): string {
  const today = isoDate();
  if (iso === today) return "Today";
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  if (iso === isoDate(yest)) return "Yesterday";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${`${s}`.padStart(2, "0")}`;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
