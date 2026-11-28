import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { AI_OUTPUT_SCHEMA, buildUserPrompt, parseAiOutput, SYSTEM_PROMPT } from "@/lib/ai-questions";
import type { QuestionInput, QuestionType } from "@/lib/questions";

export const AI_MODEL = "claude-opus-5-5";
export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 20);

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export type GenerationResult =
  | { ok: true; questions: QuestionInput[]; dropped: number }
  | { ok: false; error: string };

/**
 * Asks Claude for revision questions built from course content.
 * Only the course text and the teacher's settings are sent — never any student data (Loi 25).
 */
export async function generateQuestions(input: {
  content: string;
  types: QuestionType[];
  count: number;
  notes: string;
}): Promise<GenerationResult> {
  if (!aiConfigured()) return { ok: false, error: "La génération par IA n'est pas configurée sur ce serveur." };
  const client = new Anthropic();

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: 16000,
      // Re-run on Anthropic's recommended model if a safety classifier declines the request.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: AI_OUTPUT_SCHEMA as unknown as Record<string, unknown> },
      },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserPrompt(input.content, input.types, input.count, input.notes) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      return { ok: false, error: "La clé d'API Anthropic est invalide ou n'a pas les droits nécessaires." };
    }
    if (e instanceof Anthropic.RateLimitError) {
      return { ok: false, error: "Le service d'IA est très sollicité. Réessayez dans une minute." };
    }
    if (e instanceof Anthropic.BadRequestError) {
      return { ok: false, error: "La demande a été refusée par le service d'IA (contenu trop long ?)." };
    }
    if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.APIError) {
      return { ok: false, error: "Le service d'IA est momentanément indisponible. Réessayez plus tard." };
    }
    throw e;
  }

  if (response.stop_reason === "refusal") {
    return { ok: false, error: "Le service d'IA a refusé de traiter ce contenu." };
  }
  if (response.stop_reason === "max_tokens") {
    return { ok: false, error: "La réponse de l'IA a été coupée. Demandez moins de questions ou un extrait plus court." };
  }
  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  const parsed = parseAiOutput(text, input.types);
  if (parsed.questions.length === 0) {
    return { ok: false, error: "L'IA n'a proposé aucune question exploitable. Essayez avec un autre extrait." };
  }
  return { ok: true, ...parsed };
}
