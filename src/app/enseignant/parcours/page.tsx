import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Mes parcours · Ancrage" };

export default async function DecksPage() {
  const teacher = await requireUser("TEACHER");
  const decks = await db.deck.findMany({
    where: { teacherId: teacher.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { questions: true, assignments: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mes parcours</h1>
        <Link href="/enseignant/parcours/nouveau" className="btn-primary">Nouveau parcours</Link>
      </div>
      {decks.length === 0 ? (
        <div className="card text-slate-600">
          Aucun parcours. Un parcours est une série de questions que vous attribuez à une ou plusieurs classes.
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {decks.map((d) => (
            <li key={d.id}>
              <Link href={`/enseignant/parcours/${d.id}`} className="card block hover:border-brand-500">
                <p className="font-semibold">{d.title}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {d._count.questions} question{d._count.questions > 1 ? "s" : ""} ·{" "}
                  {d._count.assignments === 0
                    ? "non attribué"
                    : `${d._count.assignments} classe${d._count.assignments > 1 ? "s" : ""}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
