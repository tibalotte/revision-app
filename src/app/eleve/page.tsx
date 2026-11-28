import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { leaveClassroom } from "@/app/actions/classrooms";
import { ConfirmButton } from "@/components/confirm-button";
import { accessibleDeckWhere, computeProgress } from "@/lib/review-service";
import { dayKey, forecast } from "@/lib/planning";
import { formatDate, formatFromNow } from "@/lib/format";
import { JoinClassroomForm } from "./join-classroom-form";

export const metadata = { title: "Mes révisions · Ancrage" };

export default async function StudentHome() {
  const student = await requireUser("STUDENT");
  const now = new Date();
  const [enrollments, decks] = await Promise.all([
    db.enrollment.findMany({
      where: { studentId: student.id },
      orderBy: { joinedAt: "desc" },
      include: { classroom: { include: { teacher: { select: { name: true } } } } },
    }),
    db.deck.findMany({
      where: accessibleDeckWhere(student.id),
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      include: { questions: { select: { id: true } } },
    }),
  ]);
  const cards = await db.reviewCard.findMany({
    where: { studentId: student.id, questionId: { in: decks.flatMap((d) => d.questions.map((q) => q.id)) } },
  });
  const cardMap = new Map(cards.map((c) => [c.questionId, c]));
  const today = dayKey(now);

  const rows = decks.map((d) => {
    const progress = computeProgress(d, cardMap, now);
    const todayCount =
      progress.fresh + d.questions.filter((q) => cardMap.has(q.id) && dayKey(cardMap.get(q.id)!.due) <= today).length;
    return { deck: d, progress, todayCount };
  });
  const totalFresh = rows.reduce((s, r) => s + r.progress.fresh, 0);
  const days = forecast(cards.map((c) => c.due), totalFresh, now);
  const max = Math.max(1, ...days.map((d) => d.count));
  const todayTotal = days[0].count;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Bonjour {student.name}</h1>

      {decks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Mon planning</h2>
            <Link href="/eleve/progression" className="text-sm font-semibold text-brand-600 hover:underline">
              Ma progression →
            </Link>
          </div>
          <div className="card space-y-3">
            <p>
              {todayTotal > 0 ? (
                <>
                  <strong>{todayTotal}</strong> question{todayTotal > 1 ? "s" : ""} à réviser aujourd&apos;hui.
                </>
              ) : (
                "Tout est à jour pour aujourd'hui 🎉"
              )}
            </p>
            <div className="grid grid-cols-7 items-end gap-1" aria-label="Révisions prévues sur 7 jours">
              {days.map((d) => (
                <div key={d.key} className="flex flex-col items-center gap-1">
                  <span className="text-xs text-slate-600">{d.count || ""}</span>
                  <div className="flex h-16 w-full items-end rounded bg-slate-100">
                    <div
                      className={`w-full rounded ${d.key === today ? "bg-brand-500" : "bg-brand-100"}`}
                      style={{ height: `${(d.count / max) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs capitalize text-slate-500">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          <ul className="space-y-3">
            {rows.map(({ deck, progress, todayCount }) => {
              const pct = progress.total ? Math.round((progress.anchored / progress.total) * 100) : 0;
              return (
                <li key={deck.id} className="card space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{deck.title}</p>
                      <p className="text-sm text-slate-600">
                        {progress.anchored} / {progress.total} ancrées
                        {deck.dueDate && <> · échéance {formatDate(deck.dueDate)}</>}
                      </p>
                    </div>
                    <Link href={`/eleve/parcours/${deck.id}`} className={todayCount > 0 ? "btn-primary" : "btn-secondary"}>
                      {todayCount > 0 ? `Réviser (${todayCount})` : "Ouvrir"}
                    </Link>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full bg-green-500" style={{ width: `${pct}%` }} />
                  </div>
                  {todayCount === 0 && progress.nextDue && (
                    <p className="text-xs text-slate-500">Prochaine révision {formatFromNow(progress.nextDue, now)}.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Mes classes</h2>
        <JoinClassroomForm />
        {enrollments.length === 0 ? (
          <p className="card text-slate-600">Vous n&apos;avez rejoint aucune classe. Saisissez le code de votre enseignant ci-dessus.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {enrollments.map(({ classroom }) => (
              <li key={classroom.id} className="card flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{classroom.name}</p>
                  <p className="text-sm text-slate-600">{classroom.teacher.name}</p>
                </div>
                <form action={leaveClassroom.bind(null, classroom.id)}>
                  <ConfirmButton message={`Quitter la classe « ${classroom.name} » ? Vos résultats de révision liés à cette classe seront supprimés.`}>
                    Quitter
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
