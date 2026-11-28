import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteDeck, deleteQuestion, moveQuestion, setDeckAssignments, updateDeck } from "@/app/actions/decks";
import { DeckForm } from "@/components/deck-form";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { QUESTION_TYPES, summarizePrompt, TYPE_LABELS } from "@/lib/questions";

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({
    where: { id, teacherId: teacher.id },
    include: { questions: { orderBy: { position: "asc" } }, assignments: { select: { classroomId: true } } },
  });
  if (!deck) notFound();
  const classrooms = await db.classroom.findMany({ where: { teacherId: teacher.id }, orderBy: { name: "asc" } });
  const assigned = new Set(deck.assignments.map((a) => a.classroomId));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/enseignant/parcours" className="text-sm text-brand-600 hover:underline">← Mes parcours</Link>
          <h1 className="text-2xl font-bold">{deck.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {deck.assignments.length > 0 && (
            <Link href={`/enseignant/parcours/${deck.id}/suivi`} className="btn-primary">Suivi des élèves</Link>
          )}
          {deck.questions.length > 0 && (
            <Link href={`/enseignant/parcours/${deck.id}/apercu`} className="btn-secondary">Tester le parcours</Link>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Questions ({deck.questions.length})</h2>
        {deck.questions.length > 0 && (
          <ol className="card divide-y divide-slate-100 p-0">
            {deck.questions.map((q, i) => (
              <li key={q.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="w-6 text-sm text-slate-400">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-brand-600">{TYPE_LABELS[q.type]}</p>
                  <p className="truncate">{summarizePrompt(q.type, q.prompt)}</p>
                </div>
                <div className="flex gap-1">
                  <form action={moveQuestion.bind(null, deck.id, q.id, "up")}>
                    <button className="btn-secondary px-2" disabled={i === 0} aria-label="Monter">↑</button>
                  </form>
                  <form action={moveQuestion.bind(null, deck.id, q.id, "down")}>
                    <button className="btn-secondary px-2" disabled={i === deck.questions.length - 1} aria-label="Descendre">↓</button>
                  </form>
                  <Link href={`/enseignant/parcours/${deck.id}/questions/${q.id}`} className="btn-secondary">Modifier</Link>
                  <form action={deleteQuestion.bind(null, deck.id, q.id)}>
                    <ConfirmButton message="Supprimer cette question ?">Supprimer</ConfirmButton>
                  </form>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="card space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-700">Ajouter une question</p>
            <Link href={`/enseignant/parcours/${deck.id}/generer`} className="btn-primary">✨ Générer avec l&apos;IA</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUESTION_TYPES.map((t) => (
              <Link key={t} href={`/enseignant/parcours/${deck.id}/questions/nouvelle?type=${t}`} className="btn-secondary">
                + {TYPE_LABELS[t]}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Classes</h2>
        {classrooms.length === 0 ? (
          <p className="card text-slate-600">
            Créez d&apos;abord une <Link href="/enseignant/classes/nouvelle" className="text-brand-600 underline">classe</Link>{" "}
            pour lui attribuer ce parcours.
          </p>
        ) : (
          <form action={setDeckAssignments.bind(null, deck.id)} className="card space-y-3">
            <p className="text-sm text-slate-600">Les élèves des classes cochées voient ce parcours.</p>
            {classrooms.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input type="checkbox" name="classroomId" value={c.id} defaultChecked={assigned.has(c.id)} />
                {c.name}
              </label>
            ))}
            <SubmitButton pendingText="Enregistrement…">Enregistrer les classes</SubmitButton>
          </form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Informations</h2>
        <DeckForm action={updateDeck.bind(null, deck.id)} initial={deck} submitLabel="Enregistrer" />
      </section>

      <section className="border-t border-slate-200 pt-6">
        <form action={deleteDeck.bind(null, deck.id)}>
          <ConfirmButton message="Supprimer définitivement ce parcours et toutes ses questions ?">
            Supprimer le parcours
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
