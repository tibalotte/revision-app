"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  describeExpected,
  gradeSubmitted,
  parseSubmittedAnswer,
  toPublicQuestion,
  type PublicQuestion,
} from "@/lib/questions";
import { isAnchored, review } from "@/lib/srs";
import { asInput, computeProgress, loadDeckForStudent, pickNext, shuffle, type DeckProgress } from "@/lib/review-service";

export type NextResult = { question: PublicQuestion | null; progress: DeckProgress };

export async function nextQuestion(deckId: string, excludeId: string | null, ahead: boolean): Promise<NextResult> {
  const student = await requireUser("STUDENT");
  const loaded = await loadDeckForStudent(student.id, deckId);
  if (!loaded) throw new Error("Parcours introuvable.");
  const now = new Date();
  const q = pickNext(loaded.deck.questions, loaded.cards, now, excludeId, ahead);
  return {
    question: q ? toPublicQuestion(q.id, asInput(q), shuffle) : null,
    progress: computeProgress(loaded.deck, loaded.cards, now),
  };
}

export type SubmitResult = {
  correct: boolean;
  expected: string | null;
  explanation: string | null;
  anchored: boolean;
  streak: number;
  progress: DeckProgress;
};

export async function submitReview(deckId: string, questionId: string, payload: unknown): Promise<SubmitResult> {
  const student = await requireUser("STUDENT");
  const answer = parseSubmittedAnswer(payload);
  if (!answer) throw new Error("Réponse invalide.");
  const loaded = await loadDeckForStudent(student.id, deckId);
  const question = loaded?.deck.questions.find((q) => q.id === questionId);
  if (!loaded || !question) throw new Error("Question introuvable.");

  const input = asInput(question);
  const correct = gradeSubmitted(input, answer);
  const now = new Date();
  const outcome = review(loaded.cards.get(questionId) ?? null, correct, now, loaded.deck.dueDate);

  const [card] = await db.$transaction([
    db.reviewCard.upsert({
      where: { studentId_questionId: { studentId: student.id, questionId } },
      create: { studentId: student.id, questionId, ...outcome.columns, streak: outcome.streak },
      update: { ...outcome.columns, streak: outcome.streak },
    }),
    // Only right/wrong and the time are kept — never the typed answer (minimisation).
    db.reviewLog.create({ data: { studentId: student.id, questionId, correct, rating: outcome.rating, reviewedAt: now } }),
  ]);
  loaded.cards.set(questionId, card);

  return {
    correct,
    expected: correct ? null : describeExpected(input),
    explanation: question.explanation,
    anchored: isAnchored(outcome.streak, loaded.deck.anchorThreshold),
    streak: outcome.streak,
    progress: computeProgress(loaded.deck, loaded.cards, now),
  };
}
