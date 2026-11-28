import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { leaveClassroom } from "@/app/actions/classrooms";
import { ConfirmButton } from "@/components/confirm-button";
import { JoinClassroomForm } from "./join-classroom-form";

export const metadata = { title: "Mes classes · Ancrage" };

export default async function StudentHome() {
  const student = await requireUser("STUDENT");
  const enrollments = await db.enrollment.findMany({
    where: { studentId: student.id },
    orderBy: { joinedAt: "desc" },
    include: {
      classroom: {
        include: {
          teacher: { select: { name: true } },
          assignments: {
            orderBy: { createdAt: "desc" },
            include: { deck: { select: { id: true, title: true, _count: { select: { questions: true } } } } },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bonjour {student.name}</h1>
      <JoinClassroomForm />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Mes classes</h2>
        {enrollments.length === 0 ? (
          <p className="card text-slate-600">Vous n&apos;avez rejoint aucune classe. Saisissez le code de votre enseignant ci-dessus.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 sm:items-start">
            {enrollments.map(({ classroom }) => (
              <li key={classroom.id} className="card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{classroom.name}</p>
                    <p className="text-sm text-slate-600">{classroom.teacher.name}</p>
                  </div>
                  <form action={leaveClassroom.bind(null, classroom.id)}>
                    <ConfirmButton message={`Quitter la classe « ${classroom.name} » ?`}>Quitter</ConfirmButton>
                  </form>
                </div>
                {classroom.assignments.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun parcours pour l&apos;instant.</p>
                ) : (
                  <ul className="space-y-2">
                    {classroom.assignments.map(({ deck }) => (
                      <li key={deck.id}>
                        <Link
                          href={`/eleve/parcours/${deck.id}`}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 hover:border-brand-500"
                        >
                          <span className="font-medium">{deck.title}</span>
                          <span className="text-sm text-slate-500">{deck._count.questions} q.</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
