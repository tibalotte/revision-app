import "server-only";
import { randomInt } from "node:crypto";
import type { Question, ReviewCard } from "@prisma/client";
import { db } from "@/lib/db";
import { isAnchored, isDue } from "@/lib/srs";
export { pickNext } from "@/lib/srs";
import type { QuestionInput } from "@/lib/questions";

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function asInput(q: Pick<Question, "type" | "prompt" | "data" | "explanation">): QuestionInput {
  return { type: q.type, prompt: q.prompt, explanation: q.explanation ?? undefined, data: q.data } as QuestionInput;
}

/** Decks a student may review: assigned to a classroom they belong to. */
export function accessibleDeckWhere(studentId: string) {
  return { assignments: { some: { classroom: { enrollments: { some: { studentId } } } } } };
}

export async function loadDeckForStudent(studentId: string, deckId: string) {
  const deck = await db.deck.findFirst({
    where: { id: deckId, ...accessibleDeckWhere(studentId) },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!deck) return null;
  const cards = await db.reviewCard.findMany({
    where: { studentId, questionId: { in: deck.questions.map((q) => q.id) } },
  });
  return { deck, cards: new Map(cards.map((c) => [c.questionId, c])) };
}

export type DeckProgress = {
  total: number;
  anchored: number;
  dueNow: number;
  fresh: number;
  nextDue: string | null;
  deadline: string | null;
  threshold: number;
};

export function computeProgress(
  deck: { questions: Pick<Question, "id">[]; anchorThreshold: number; dueDate: Date | null },
  cards: Map<string, ReviewCard>,
  now: Date,
): DeckProgress {
  let anchored = 0;
  let dueNow = 0;
  let fresh = 0;
  let nextDue: Date | null = null;
  for (const q of deck.questions) {
    const c = cards.get(q.id);
    if (!c) {
      fresh++;
      continue;
    }
    if (isAnchored(c.streak, deck.anchorThreshold)) anchored++;
    if (isDue(c, now)) dueNow++;
    else if (!nextDue || c.due < nextDue) nextDue = c.due;
  }
  return {
    total: deck.questions.length,
    anchored,
    dueNow,
    fresh,
    nextDue: nextDue?.toISOString() ?? null,
    deadline: deck.dueDate?.toISOString() ?? null,
    threshold: deck.anchorThreshold,
  };
}

/**
 * Loi 25 — conservation limitée : once a student no longer belongs to any classroom
 * where a deck is assigned, their review data for that deck is deleted.
 */
export async function purgeInaccessibleReviews(studentIds: string[]) {
  for (const studentId of studentIds) {
    const where = { studentId, question: { deck: { NOT: accessibleDeckWhere(studentId) } } };
    await db.$transaction([db.reviewLog.deleteMany({ where }), db.reviewCard.deleteMany({ where })]);
  }
}
