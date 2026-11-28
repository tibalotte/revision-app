import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { computeDeckStats, hardestQuestions, percent } from "@/lib/stats";
import { summarizePrompt, TYPE_LABELS } from "@/lib/questions";
import { formatFromNow } from "@/lib/format";

export const metadata = { title: "Suivi du parcours · Ancrage" };

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Bar({ value, tone = "brand" }: { value: number | null; tone?: "brand" | "green" | "rate" }) {
  const v = value ?? 0;
  const color =
    tone === "rate" ? (v >= 0.75 ? "bg-green-500" : v >= 0.5 ? "bg-amber-400" : "bg-red-400") : tone === "green" ? "bg-green-500" : "bg-brand-500";
  return (
    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200" aria-hidden>
      {value !== null && <div className={`h-full ${color}`} style={{ width: `${v * 100}%` }} />}
    </div>
  );
}

export default async function DeckDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ classe?: string }>;
}) {
  const [{ id }, { classe }] = await Promise.all([params, searchParams]);
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({
    where: { id, teacherId: teacher.id },
    include: {
      questions: { orderBy: { position: "asc" } },
      assignments: { include: { classroom: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!deck) notFound();

  const classrooms = deck.assignments.map((a) => a.classroom);
  const selected = classrooms.find((c) => c.id === classe) ?? classrooms[0];

  const header = (
    <div className="space-y-1">
      <Link href={`/enseignant/parcours/${deck.id}`} className="text-sm text-brand-600 hover:underline">← {deck.title}</Link>
      <h1 className="text-2xl font-bold">Suivi : {deck.title}</h1>
    </div>
  );

  if (!selected) {
    return (
      <div className="space-y-6">
        {header}
        <p className="card text-slate-600">Ce parcours n&apos;est attribué à aucune classe : il n&apos;y a rien à suivre pour l&apos;instant.</p>
      </div>
    );
  }

  const enrollments = await db.enrollment.findMany({
    where: { classroomId: selected.id },
    include: { student: { select: { id: true, name: true } } },
  });
  const studentIds = enrollments.map((e) => e.student.id);
  const questionIds = deck.questions.map((q) => q.id);
  const [groups, cards] = await Promise.all([
    db.reviewLog.groupBy({
      by: ["studentId", "questionId", "correct"],
      where: { studentId: { in: studentIds }, questionId: { in: questionIds } },
      _count: { _all: true },
      _max: { reviewedAt: true },
    }),
    db.reviewCard.findMany({
      where: { studentId: { in: studentIds }, questionId: { in: questionIds } },
      select: { studentId: true, questionId: true, streak: true },
    }),
  ]);

  const now = new Date();
  const stats = computeDeckStats({
    students: enrollments.map((e) => e.student),
    questions: deck.questions,
    attempts: groups.map((g) => ({
      studentId: g.studentId,
      questionId: g.questionId,
      correct: g.correct,
      count: g._count._all,
      last: g._max.reviewedAt!,
    })),
    cards,
    threshold: deck.anchorThreshold,
    now,
  });
  const byId = new Map(deck.questions.map((q) => [q.id, q]));
  const hardest = hardestQuestions(stats.questions);
  const total = deck.questions.length;

  return (
    <div className="space-y-8">
      {header}

      {classrooms.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Classe">
          {classrooms.map((c) => (
            <Link
              key={c.id}
              href={`?classe=${c.id}`}
              className={c.id === selected.id ? "btn-primary" : "btn-secondary"}
              aria-current={c.id === selected.id ? "page" : undefined}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Élèves actifs" value={`${stats.summary.activeLast7Days} / ${stats.summary.studentCount}`} hint="7 derniers jours" />
        <Tile label="Complétion" value={percent(stats.summary.avgCompletion)} hint="questions déjà vues" />
        <Tile label="Ancrage" value={percent(stats.summary.avgAnchored)} hint={`seuil : ${deck.anchorThreshold} d'affilée`} />
        <Tile label="Réussite" value={percent(stats.summary.successRate)} hint="toutes réponses" />
      </section>

      {hardest.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">À retravailler en classe</h2>
          <ul className="space-y-2">
            {hardest.map((q) => {
              const question = byId.get(q.id)!;
              return (
                <li key={q.id} className="card flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50 p-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase text-amber-700">
                      Q{q.position + 1} · {TYPE_LABELS[question.type]}
                    </p>
                    <p className="truncate">{summarizePrompt(question.type, question.prompt)}</p>
                  </div>
                  <p className="text-sm">
                    <strong>{percent(q.successRate)}</strong> de réussite · {q.attempts} réponses
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Par élève</h2>
        {stats.students.length === 0 ? (
          <p className="card text-slate-600">
            Aucun élève dans {selected.name}. Donnez-leur le code de la classe.
          </p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Élève</th>
                  <th className="px-4 py-2 font-medium">Complétion</th>
                  <th className="px-4 py-2 font-medium">Ancrées</th>
                  <th className="px-4 py-2 font-medium">Réussite</th>
                  <th className="px-4 py-2 font-medium">Dernière activité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.students.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2 font-medium">{s.name}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Bar value={s.completion} />
                        {percent(s.completion)}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Bar value={total ? s.anchored / total : 0} tone="green" />
                        {s.anchored} / {total}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Bar value={s.successRate} tone="rate" />
                        {percent(s.successRate)}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-slate-600">
                      {s.lastActivity ? formatFromNow(s.lastActivity, now) : "jamais"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Par question</h2>
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Question</th>
                <th className="px-4 py-2 font-medium">Réussite</th>
                <th className="px-4 py-2 font-medium">Réponses</th>
                <th className="px-4 py-2 font-medium">Vue par</th>
                <th className="px-4 py-2 font-medium">Ancrée par</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.questions.map((q) => {
                const question = byId.get(q.id)!;
                return (
                  <tr key={q.id}>
                    <td className="max-w-xs px-4 py-2">
                      <p className="text-xs text-slate-500">
                        Q{q.position + 1} · {TYPE_LABELS[question.type]}
                      </p>
                      <p className="truncate">{summarizePrompt(question.type, question.prompt)}</p>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Bar value={q.successRate} tone="rate" />
                        {percent(q.successRate)}
                      </div>
                    </td>
                    <td className="px-4 py-2">{q.attempts}</td>
                    <td className="px-4 py-2">
                      {q.seenBy} / {stats.summary.studentCount}
                    </td>
                    <td className="px-4 py-2">
                      {q.anchoredBy} / {stats.summary.studentCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        Ces indicateurs servent à adapter votre enseignement. Ils ne doivent pas servir, seuls, à noter ou à
        sanctionner un élève (Loi 25 : pas de décision fondée exclusivement sur un traitement automatisé).
      </p>
    </div>
  );
}
