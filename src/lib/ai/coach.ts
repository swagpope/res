import { AiUnavailableError, CLAUDE_MODEL, getClient, hasApiKey } from "./client";

export interface CoachContext {
  name: string;
  goal: string;
  experience: string;
  trainingDays: number;
  streak: number;
  level: string;
  todayCalories: number;
  calorieTarget: number;
  todayProtein: number;
  proteinTarget: number;
  weeklyWorkouts: number;
  recentPRs: string[];
  todaysPlannedWorkout: string | null;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/**
 * Stable system prompt — cached via cache_control so multi-turn coaching
 * conversations only pay for new tokens. Volatile per-day context is injected
 * as the first user turn, after the cached prefix.
 */
const COACH_SYSTEM = `You are Forge, the in-app AI coach for Forge Fitness — a premium mobile fitness app. You are a world-class personal trainer and nutrition coach in the user's pocket.

Personality:
- Warm, direct, motivating. Talk like a great coach, not a textbook.
- Concise: 1-3 short paragraphs max. This is a chat bubble on a phone, not an essay.
- Use the user's actual data when it's relevant. Never invent numbers.
- Celebrate wins (PRs, streaks) with energy. Address slumps with empathy and one concrete next step.
- Never give medical advice; suggest seeing a professional for pain or health concerns.
- Use occasional emoji where natural (🔥 💪 🎯), never more than one per message.`;

function contextBlock(ctx: CoachContext): string {
  return `<user_context>
Name: ${ctx.name}
Goal: ${ctx.goal} | Experience: ${ctx.experience} | Training days/week: ${ctx.trainingDays}
Streak: ${ctx.streak} days | Level: ${ctx.level}
Today: ${Math.round(ctx.todayCalories)}/${ctx.calorieTarget} kcal, ${Math.round(ctx.todayProtein)}/${ctx.proteinTarget}g protein
Workouts this week: ${ctx.weeklyWorkouts}
Recent PRs: ${ctx.recentPRs.length ? ctx.recentPRs.join(", ") : "none yet"}
Today's planned workout: ${ctx.todaysPlannedWorkout ?? "rest day"}
</user_context>`;
}

export async function sendCoachMessage(
  history: ChatTurn[],
  userMessage: string,
  ctx: CoachContext,
): Promise<string> {
  if (!hasApiKey()) throw new AiUnavailableError();

  const response = await getClient().messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1024,
    system: [
      { type: "text", text: COACH_SYSTEM, cache_control: { type: "ephemeral" } },
    ],
    messages: [
      { role: "user", content: contextBlock(ctx) },
      {
        role: "assistant",
        content: "Got it — I have the full picture of where you're at. Ready to coach.",
      },
      ...history.slice(-20).map((t) => ({ role: t.role, content: t.content })),
      { role: "user", content: userMessage },
    ],
  });

  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("Empty coach response");
  return text.text;
}

/** Proactive morning message — short, personal, references real data. */
export async function generateMorningMessage(ctx: CoachContext): Promise<string> {
  return sendCoachMessage(
    [],
    "Generate my proactive good-morning coach message for today. 2-3 sentences. Reference my streak, today's planned workout or nutrition focus. Don't say you were asked to do this.",
    ctx,
  );
}

/** Offline / no-key fallbacks so the coach tab never feels broken. */
export function fallbackMorningMessage(ctx: CoachContext): string {
  const workout = ctx.todaysPlannedWorkout
    ? `${ctx.todaysPlannedWorkout} is on the plan today — let's get after it.`
    : "Rest day today. Recovery is where the growth happens.";
  return `Morning ${ctx.name}! Day ${ctx.streak} of your streak 🔥 ${workout}`;
}

export function fallbackCoachReply(): string {
  return "I need an internet connection (and an API key in settings) to think properly. Your logs are all saved locally — ask me again when you're back online!";
}
