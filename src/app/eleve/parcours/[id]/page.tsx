import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { toPublicQuestion } from "@/lib/questions";
import { asInput, computeProgress, loadDeckForStudent, pickNext, shuffle } from "@/lib/review-service";
import { ReviewSession } from "@/components/questions/review-session";

export const metadata = { title: "Révision · Ancrage" };

export default async function StudentDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await requireUser("STUDENT");
  const loaded = await loadDeckForStudent(student.id, id);
  if (!loaded) notFound();
  const { deck, cards } = loaded;
  const now = new Date();
  const first = pickNext(deck.questions, cards, now, null, false);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/eleve" className="text-sm text-brand-600 hover:underline">← Mes révisions</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{deck.title}</h1>
        {deck.questions.length > 0 && (
          <Link href={`/eleve/parcours/${deck.id}/examen`} className="btn-secondary">Mode examen</Link>
        )}
      </div>
      {deck.description && <p className="text-slate-600">{deck.description}</p>}
      {deck.questions.length === 0 ? (
        <p className="card text-slate-600">Ce parcours ne contient pas encore de questions.</p>
      ) : (
        <ReviewSession
          deckId={deck.id}
          initial={{
            question: first ? toPublicQuestion(first.id, asInput(first), shuffle) : null,
            progress: computeProgress(deck, cards, now),
          }}
        />
      )}
      <p className="text-xs text-slate-500">
        Vos résultats (juste ou faux, et la date) sont enregistrés pour planifier vos révisions et sont visibles par
        votre enseignant. Le texte de vos réponses n&apos;est pas conservé.{" "}
        <Link href="/confidentialite" className="underline">En savoir plus</Link>
      </p>
    </div>
  );
}
