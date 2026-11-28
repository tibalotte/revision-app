import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { toPublicQuestion } from "@/lib/questions";
import { asInput, loadDeckForStudent, shuffle } from "@/lib/review-service";
import { ExamSession } from "@/components/questions/exam-session";

export const metadata = { title: "Mode examen · Ancrage" };
export const dynamic = "force-dynamic";

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await requireUser("STUDENT");
  const loaded = await loadDeckForStudent(student.id, id);
  if (!loaded) notFound();
  const questions = shuffle(loaded.deck.questions).map((q) => toPublicQuestion(q.id, asInput(q), shuffle));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/eleve/parcours/${loaded.deck.id}`} className="text-sm text-brand-600 hover:underline">← {loaded.deck.title}</Link>
      <h1 className="text-2xl font-bold">Mode examen</h1>
      {questions.length === 0 ? (
        <p className="card text-slate-600">Ce parcours ne contient pas encore de questions.</p>
      ) : (
        <ExamSession deckId={loaded.deck.id} questions={questions} />
      )}
    </div>
  );
}
