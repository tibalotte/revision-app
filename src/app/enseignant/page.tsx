import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Mes classes · Ancrage" };

export default async function TeacherHome() {
  const teacher = await requireUser("TEACHER");
  const classrooms = await db.classroom.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { enrollments: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mes classes</h1>
        <Link href="/enseignant/classes/nouvelle" className="btn-primary">Nouvelle classe</Link>
      </div>
      {classrooms.length === 0 ? (
        <div className="card text-slate-600">
          Aucune classe pour l&apos;instant. Créez-en une, puis donnez son code à vos élèves pour qu&apos;ils la rejoignent.
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {classrooms.map((c) => (
            <li key={c.id}>
              <Link href={`/enseignant/classes/${c.id}`} className="card block hover:border-brand-500">
                <p className="font-semibold">{c.name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {c._count.enrollments} élève{c._count.enrollments > 1 ? "s" : ""} · code{" "}
                  <span className="font-mono font-semibold">{c.inviteCode}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
