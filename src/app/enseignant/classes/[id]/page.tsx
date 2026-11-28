import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteClassroom, regenerateInviteCode, removeStudent } from "@/app/actions/classrooms";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";

export default async function ClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireUser("TEACHER");
  const classroom = await db.classroom.findFirst({
    where: { id, teacherId: teacher.id },
    include: {
      enrollments: {
        orderBy: { joinedAt: "asc" },
        include: { student: { select: { id: true, name: true } } },
      },
      assignments: { include: { deck: { select: { id: true, title: true } } } },
    },
  });
  if (!classroom) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{classroom.name}</h1>
        {classroom.description && <p className="mt-1 text-slate-600">{classroom.description}</p>}
      </div>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600">Code à donner aux élèves</p>
          <p className="font-mono text-3xl font-bold tracking-widest text-brand-600">{classroom.inviteCode}</p>
        </div>
        <form action={regenerateInviteCode.bind(null, classroom.id)}>
          <SubmitButton className="btn-secondary" pendingText="…">Générer un nouveau code</SubmitButton>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Parcours attribués ({classroom.assignments.length})</h2>
        {classroom.assignments.length === 0 ? (
          <p className="card text-slate-600">
            Aucun parcours. Attribuez-en un depuis la page{" "}
            <Link href="/enseignant/parcours" className="text-brand-600 underline">Parcours</Link>.
          </p>
        ) : (
          <ul className="card divide-y divide-slate-100 p-0">
            {classroom.assignments.map(({ deck }) => (
              <li key={deck.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <Link href={`/enseignant/parcours/${deck.id}`} className="font-medium hover:text-brand-600">{deck.title}</Link>
                <Link href={`/enseignant/parcours/${deck.id}/suivi?classe=${classroom.id}`} className="btn-secondary">Suivi</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Élèves ({classroom.enrollments.length})</h2>
        {classroom.enrollments.length === 0 ? (
          <p className="card text-slate-600">Aucun élève inscrit pour l&apos;instant.</p>
        ) : (
          <ul className="card divide-y divide-slate-100 p-0">
            {classroom.enrollments.map(({ student }) => (
              <li key={student.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <p className="font-medium">{student.name}</p>
                <form action={removeStudent.bind(null, classroom.id, student.id)}>
                  <ConfirmButton message={`Retirer ${student.name} de la classe ?`}>Retirer</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-t border-slate-200 pt-6">
        <form action={deleteClassroom.bind(null, classroom.id)}>
          <ConfirmButton message="Supprimer définitivement cette classe et ses inscriptions ?">
            Supprimer la classe
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
