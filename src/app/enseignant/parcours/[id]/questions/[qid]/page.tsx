import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { QuestionInput } from "@/lib/questions";
import { QuestionEditor } from "@/components/questions/question-editor";

export const metadata = { title: "Modifier la question · Ancrage" };

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string; qid: string }> }) {
  const { id, qid } = await params;
  const teacher = await requireUser("TEACHER");
  const question = await db.question.findFirst({
    where: { id: qid, deckId: id, deck: { teacherId: teacher.id } },
    include: { deck: { select: { title: true } } },
  });
  if (!question) notFound();
  const initial = {
    type: question.type,
    prompt: question.prompt,
    explanation: question.explanation ?? undefined,
    data: question.data,
  } as QuestionInput;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm text-slate-600">{question.deck.title}</p>
      <h1 className="text-2xl font-bold">Modifier la question</h1>
      <QuestionEditor deckId={id} questionId={question.id} initial={initial} />
    </div>
  );
}
