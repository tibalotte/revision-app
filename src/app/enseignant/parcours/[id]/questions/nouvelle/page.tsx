import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { emptyQuestion, QUESTION_TYPES, type QuestionType } from "@/lib/questions";
import { QuestionEditor } from "@/components/questions/question-editor";

export const metadata = { title: "Nouvelle question · Ancrage" };

export default async function NewQuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const [{ id }, { type }] = await Promise.all([params, searchParams]);
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({ where: { id, teacherId: teacher.id }, select: { id: true, title: true } });
  if (!deck) notFound();
  const qType: QuestionType = QUESTION_TYPES.includes(type as QuestionType) ? (type as QuestionType) : "MCQ";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm text-slate-600">{deck.title}</p>
      <h1 className="text-2xl font-bold">Nouvelle question</h1>
      <QuestionEditor deckId={deck.id} questionId={null} initial={emptyQuestion(qType)} />
    </div>
  );
}
