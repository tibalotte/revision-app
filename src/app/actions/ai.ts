"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { AI_DAILY_LIMIT, generateQuestions } from "@/lib/ai";
import { QUESTION_TYPES, validateQuestion, type QuestionInput } from "@/lib/questions";

const MAX_CONTENT = 40_000;

const requestSchema = z.object({
  content: z
    .string()
    .trim()
    .min(200, "Collez au moins un paragraphe de cours (200 caractères).")
    .max(MAX_CONTENT, `Le texte dépasse ${MAX_CONTENT.toLocaleString("fr-CA")} caractères : envoyez un extrait plus court.`),
  types: z.array(z.enum(QUESTION_TYPES)).min(1, "Choisissez au moins un type de question."),
  count: z.coerce.number().int().min(1).max(15),
  notes: z.string().trim().max(500).default(""),
});

export type ProposeResult = { error?: string; questions?: QuestionInput[]; dropped?: number; remaining?: number };

async function ownedDeck(deckId: string) {
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({ where: { id: deckId, teacherId: teacher.id }, select: { id: true } });
  if (!deck) throw new Error("Parcours introuvable.");
  return { teacher, deck };
}

/** Generates proposals. Nothing is saved to the deck until the teacher picks questions. */
export async function proposeQuestions(deckId: string, raw: unknown): Promise<ProposeResult> {
  const { teacher } = await ownedDeck(deckId);
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const used = await db.aiGeneration.count({ where: { teacherId: teacher.id, createdAt: { gte: since } } });
  if (used >= AI_DAILY_LIMIT) {
    return { error: `Limite de ${AI_DAILY_LIMIT} générations par 24 h atteinte. Réessayez plus tard.`, remaining: 0 };
  }

  const result = await generateQuestions(parsed.data);
  if (!result.ok) return { error: result.error, remaining: AI_DAILY_LIMIT - used };
  await db.aiGeneration.create({ data: { teacherId: teacher.id, questionCount: result.questions.length } });
  return { questions: result.questions, dropped: result.dropped, remaining: AI_DAILY_LIMIT - used - 1 };
}

/** Adds the questions the teacher kept (possibly edited) to the end of the deck. */
export async function addProposedQuestions(deckId: string, payload: unknown): Promise<{ error?: string; added?: number }> {
  const { deck } = await ownedDeck(deckId);
  if (!Array.isArray(payload) || payload.length === 0) return { error: "Sélectionnez au moins une question." };
  if (payload.length > 50) return { error: "Trop de questions à la fois." };
  const valid: QuestionInput[] = [];
  for (const item of payload) {
    const r = validateQuestion(item);
    if (!r.ok) return { error: `Une question n'est pas valide : ${r.error}` };
    valid.push(r.value);
  }
  const last = await db.question.aggregate({ where: { deckId: deck.id }, _max: { position: true } });
  const start = (last._max.position ?? -1) + 1;
  await db.question.createMany({
    data: valid.map((q, i) => ({
      deckId: deck.id,
      position: start + i,
      type: q.type,
      prompt: q.prompt,
      explanation: q.explanation ?? null,
      data: q.data as Prisma.InputJsonValue,
    })),
  });
  await db.deck.update({ where: { id: deck.id }, data: { updatedAt: new Date() } });
  revalidatePath(`/enseignant/parcours/${deck.id}`);
  return { added: valid.length };
}
