import { AiUnavailableError, CLAUDE_MODEL, getClient, hasApiKey } from "./client";

export interface FoodAnalysis {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: "high" | "medium" | "low";
  items: string[];
}

export interface MachineAnalysis {
  name: string;
  muscles: string[];
  equipment: string;
  howTo: string;
}

type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";

function firstText(content: { type: string }[]): string {
  const block = content.find((b) => b.type === "text") as
    | { type: "text"; text: string }
    | undefined;
  if (!block) throw new Error("Empty response from Claude");
  return block.text;
}

/** Analyse a meal photo and return an estimated macro breakdown. */
export async function analyzeFoodPhoto(
  base64: string,
  mediaType: ImageMediaType = "image/jpeg",
): Promise<FoodAnalysis> {
  if (!hasApiKey()) throw new AiUnavailableError();
  const response = await getClient().messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          {
            type: "text",
            text: "Identify the food in this photo and estimate its nutrition for the visible portion size.",
          },
        ],
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            name: { type: "string", description: "Short dish name, e.g. 'Chicken burrito bowl'" },
            calories: { type: "number" },
            protein: { type: "number", description: "grams" },
            carbs: { type: "number", description: "grams" },
            fat: { type: "number", description: "grams" },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
            items: { type: "array", items: { type: "string" }, description: "Individual foods identified" },
          },
          required: ["name", "calories", "protein", "carbs", "fat", "confidence", "items"],
          additionalProperties: false,
        },
      },
    },
  });
  return JSON.parse(firstText(response.content)) as FoodAnalysis;
}

/** Identify an unknown gym machine from a photo. */
export async function identifyMachine(
  base64: string,
  mediaType: ImageMediaType = "image/jpeg",
): Promise<MachineAnalysis> {
  if (!hasApiKey()) throw new AiUnavailableError();
  const response = await getClient().messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          {
            type: "text",
            text: "Identify this gym machine or piece of equipment, the muscles it trains, and how to use it.",
          },
        ],
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            name: { type: "string", description: "Common exercise/machine name, e.g. 'Seated Cable Row'" },
            muscles: {
              type: "array",
              items: {
                type: "string",
                enum: [
                  "chest", "back", "shoulders", "biceps", "triceps",
                  "quads", "hamstrings", "glutes", "calves", "core",
                ],
              },
            },
            equipment: { type: "string", enum: ["machine", "cable", "barbell", "dumbbell", "bodyweight", "other"] },
            howTo: { type: "string", description: "2-3 sentence usage guide" },
          },
          required: ["name", "muscles", "equipment", "howTo"],
          additionalProperties: false,
        },
      },
    },
  });
  return JSON.parse(firstText(response.content)) as MachineAnalysis;
}

/** Estimate macros for a restaurant dish described in text. */
export async function estimateRestaurantMeal(
  restaurant: string,
  dish: string,
): Promise<FoodAnalysis> {
  if (!hasApiKey()) throw new AiUnavailableError();
  const response = await getClient().messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Estimate the nutrition for one serving of "${dish}" from "${restaurant}". Use the restaurant's published nutrition if you know it, otherwise estimate from typical recipes.`,
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            name: { type: "string" },
            calories: { type: "number" },
            protein: { type: "number" },
            carbs: { type: "number" },
            fat: { type: "number" },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
            items: { type: "array", items: { type: "string" } },
          },
          required: ["name", "calories", "protein", "carbs", "fat", "confidence", "items"],
          additionalProperties: false,
        },
      },
    },
  });
  return JSON.parse(firstText(response.content)) as FoodAnalysis;
}
