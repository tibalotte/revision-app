"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { describeExpected, gradeSubmitted, parseSubmittedAnswer, summarizePrompt } from "@/lib/questions";
import { asInput, loadDeckForStudent } from "@/lib/review-service";

export type ExamResult = {
  score: number;
  total: number;
  items: { questionId: string; summary: string; answered: boolean; correct: boolean; expected: string | null; explanation: string | null }[];
};

const payloadSchema = z.array(z.object({ questionId: z.string().max(50), answer: z.unknown() })).max(500);

/**
 * Grades a mock exam. Nothing is stored and FSRS scheduling is untouched (Loi 25: no collection beyond need).
 * `order` is the order in which questions were shown; unanswered questions count as wrong.
 */
export async function gradeExam(deckId: string, order: string[], payload: unknown): Promise<ExamResult> {
  const student = await requireUser("STUDENT");
  const loaded = await loadDeckForStudent(student.id, deckId);
  if (!loaded) throw new Error("Parcours introuvable.");
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Réponses invalides.");
  const answers = new Map(parsed.data.map((a) => [a.questionId, parseSubmittedAnswer(a.answer)]));
  const byId = new Map(loaded.deck.questions.map((q) => [q.id, q]));
  const ids = order.filter((id) => byId.has(id));

  const items = ids.map((id) => {
    const q = byId.get(id)!;
    const input = asInput(q);
    const answer = answers.get(id) ?? null;
    const correct = answer ? gradeSubmitted(input, answer) : false;
    return {
      questionId: id,
      summary: summarizePrompt(q.type, q.prompt),
      answered: answer !== null,
      correct,
      expected: correct ? null : describeExpected(input),
      explanation: q.explanation,
    };
  });
  return { score: items.filter((i) => i.correct).length, total: items.length, items };
}
