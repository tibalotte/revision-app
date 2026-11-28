import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toPlayerQuestions } from "@/lib/player";
import { PracticePlayer } from "@/components/questions/practice-player";

export const metadata = { title: "Aperçu du parcours · Ancrage" };

export default async function DeckPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({
    where: { id, teacherId: teacher.id },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!deck) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/enseignant/parcours/${deck.id}`} className="text-sm text-brand-600 hover:underline">← Retour au parcours</Link>
      <h1 className="text-2xl font-bold">Aperçu : {deck.title}</h1>
      <p className="text-sm text-slate-600">Vous voyez le parcours comme un élève. Vos réponses ne sont pas enregistrées.</p>
      <PracticePlayer questions={toPlayerQuestions(deck.questions)} />
    </div>
  );
}
