import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Model provider abstraction — Google Gemini API
// ---------------------------------------------------------------------------
// The model is configurable via environment variables so the provider/model can be
// swapped without touching application code, per the technical requirements.

const MODEL = process.env.AI_MODEL || "gemini-flash-latest";
const MAX_TOKENS = Number(process.env.AI_MAX_TOKENS || 1500);

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiConfigError(
      "Missing AI_API_KEY (or GEMINI_API_KEY) environment variable. Set it in .env.local."
    );
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

export class AiConfigError extends Error {}
export class AiResponseError extends Error {}

function stripCodeFences(text: string): string {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/, "")
    .replace(/```\s*$/, "")
    .trim();
}

function extractJsonObject(text: string): string {
  const cleaned = stripCodeFences(text);
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return cleaned;
  return cleaned.slice(start, end + 1);
}

/**
 * Convert a Zod schema into the JSON Schema subset Gemini's `responseJsonSchema`
 * supports, so the model is structurally constrained to return the right shape
 * instead of merely being asked nicely in the prompt. This is what actually fixes
 * "valid JSON, but missing every field" responses — the model can no longer omit a
 * required field or invent an enum value outside the allowed set.
 */
function toGeminiJsonSchema(schema: z.ZodSchema): unknown {
  const jsonSchema = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  // Strip metadata keys Gemini doesn't recognize; harmless if left, but keep it clean.
  delete jsonSchema.$schema;
  return jsonSchema;
}

async function callModel(
  systemPrompt: string,
  userPrompt: string,
  opts: { jsonSchema?: unknown } = {}
): Promise<string> {
  const ai = getClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: MAX_TOKENS,
        ...(opts.jsonSchema
          ? { responseMimeType: "application/json", responseJsonSchema: opts.jsonSchema }
          : {}),
      },
    });
  } catch (err) {
    throw new AiResponseError(
      `AI provider request failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const text = response.text;
  if (!text) {
    throw new AiResponseError("AI provider returned no text content.");
  }
  return text;
}

/**
 * Generate a structured, schema-validated JSON object from the model.
 *
 * Reliability strategy (per spec): constrain the model with a JSON Schema derived
 * directly from the Zod schema (`responseJsonSchema`), so the response is structurally
 * forced into the right shape. Parse defensively, validate again with Zod as a second
 * line of defense, and if it still doesn't validate, retry once with the validation
 * error fed back to the model for a structured repair. If it still fails, throw a
 * controlled AiResponseError rather than letting bad data reach application logic.
 */
export async function generateStructured<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodSchema<T>
): Promise<T> {
  const jsonInstruction =
    "\n\nRespond with ONLY a single valid JSON object matching the required schema. No preamble, no markdown code fences, no explanation before or after the JSON. Every required field must be present.";

  const fullSystemPrompt = systemPrompt + jsonInstruction;
  const jsonSchema = toGeminiJsonSchema(schema);

  let lastError: string = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt =
      attempt === 0
        ? userPrompt
        : `${userPrompt}\n\nYour previous response could not be parsed/validated: ${lastError}\nReturn ONLY the corrected JSON object, matching the required shape exactly, with every required field populated.`;

    let raw: string;
    try {
      raw = await callModel(fullSystemPrompt, prompt, { jsonSchema });
    } catch (err) {
      if (attempt === 1) throw err;
      lastError = err instanceof Error ? err.message : String(err);
      continue;
    }

    const jsonText = extractJsonObject(raw);

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      lastError = "Response was not valid JSON.";
      continue;
    }

    const result = schema.safeParse(parsed);
    if (result.success) {
      return result.data;
    }
    lastError = result.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
  }

  throw new AiResponseError(
    `AI response failed schema validation after retry: ${lastError}`
  );
}

/** Free-form (non-JSON) generation, used for the opening welcome message. */
export async function generateText(systemPrompt: string, userPrompt: string): Promise<string> {
  return callModel(systemPrompt, userPrompt);
}
