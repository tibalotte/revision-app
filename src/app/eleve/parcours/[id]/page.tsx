import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toPlayerQuestions } from "@/lib/player";
import { PracticePlayer } from "@/components/questions/practice-player";

export const metadata = { title: "Révision · Ancrage" };

export default async function StudentDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await requireUser("STUDENT");
  // Accessible only through a classroom the student belongs to.
  const deck = await db.deck.findFirst({
    where: { id, assignments: { some: { classroom: { enrollments: { some: { studentId: student.id } } } } } },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!deck) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/eleve" className="text-sm text-brand-600 hover:underline">← Mes classes</Link>
      <h1 className="text-2xl font-bold">{deck.title}</h1>
      {deck.description && <p className="text-slate-600">{deck.description}</p>}
      <PracticePlayer questions={toPlayerQuestions(deck.questions)} />
    </div>
  );
}
