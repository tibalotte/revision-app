import "server-only";
import type { Question } from "@prisma/client";
import type { PlayerQuestion } from "@/components/questions/practice-player";
import { asInput } from "@/lib/review-service";

export function toPlayerQuestions(rows: Question[]): PlayerQuestion[] {
  return rows.map((r) => ({ ...asInput(r), id: r.id }));
}
