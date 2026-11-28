import "server-only";
import { randomInt } from "node:crypto";
import type { Question } from "@prisma/client";
import type { PlayerQuestion } from "@/components/questions/practice-player";

function shuffledIndexes(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Converts DB rows into player questions; shuffles matching right-hand items server-side (no hydration mismatch). */
export function toPlayerQuestions(rows: Question[]): PlayerQuestion[] {
  return rows.map((r) => {
    const q = {
      id: r.id,
      type: r.type,
      prompt: r.prompt,
      explanation: r.explanation ?? undefined,
      data: r.data,
    } as PlayerQuestion;
    if (q.type === "MATCHING") q.rightOrder = shuffledIndexes(q.data.pairs.length);
    return q;
  });
}
