import Anthropic from "@anthropic-ai/sdk";

/**
 * Claude powers FuelScan photo analysis, machine recognition and the coach.
 *
 * The key ships via EXPO_PUBLIC_ANTHROPIC_API_KEY for development. In
 * production this client should point at your own backend proxy instead of
 * embedding a key in the binary.
 */
export const CLAUDE_MODEL = "claude-sonnet-4-6";

let client: Anthropic | null = null;

export function hasApiKey(): boolean {
  return !!process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
}

export function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY,
      // React Native is a client environment; see note above about proxying.
      dangerouslyAllowBrowser: true,
    });
  }
  return client;
}

export class AiUnavailableError extends Error {
  constructor(message = "AI features need an internet connection and an API key.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}
