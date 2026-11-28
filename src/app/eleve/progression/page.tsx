import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { accessibleDeckWhere } from "@/lib/review-service";
import { activeStreak, dailyActivity, dayKey } from "@/lib/planning";
import { percent } from "@/lib/stats";

export const metadata = { title: "Ma progression · Ancrage" };

export default async function ProgressPage() {
  const student = await requireUser("STUDENT");
  const now = new Date();
  const since = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const [logs, decks, cards] = await Promise.all([
    db.reviewLog.findMany({
      where: { studentId: student.id, reviewedAt: { gte: since } },
      select: { reviewedAt: true, correct: true, questionId: true },
    }),
    db.deck.findMany({
      where: accessibleDeckWhere(student.id),
      orderBy: { title: "asc" },
      select: { id: true, title: true, anchorThreshold: true, questions: { select: { id: true } } },
    }),
    db.reviewCard.findMany({ where: { studentId: student.id }, select: { questionId: true, streak: true } }),
  ]);

  const days = dailyActivity(logs, now);
  const max = Math.max(1, ...days.map((d) => d.correct + d.wrong));
  const recent = days.reduce((a, d) => ({ c: a.c + d.correct, w: a.w + d.wrong }), { c: 0, w: 0 });
  const streak = activeStreak(new Set(logs.map((l) => dayKey(l.reviewedAt))), now);
  const streakById = new Map(cards.map((c) => [c.questionId, c.streak]));
  const logsByQuestion = new Map<string, { c: number; n: number }>();
  for (const l of logs) {
    const e = logsByQuestion.get(l.questionId) ?? { c: 0, n: 0 };
    e.n++;
    if (l.correct) e.c++;
    logsByQuestion.set(l.questionId, e);
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/eleve" className="text-sm text-brand-600 hover:underline">← Mes révisions</Link>
        <h1 className="text-2xl font-bold">Ma progression</h1>
      </div>

      <section className="grid grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-xs uppercase text-slate-500">Série</p>
          <p className="text-2xl font-bold">{streak} j</p>
          <p className="text-xs text-slate-500">jours d&apos;affilée</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase text-slate-500">Réponses</p>
          <p className="text-2xl font-bold">{recent.c + recent.w}</p>
          <p className="text-xs text-slate-500">14 derniers jours</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase text-slate-500">Réussite</p>
          <p className="text-2xl font-bold">{percent(recent.c + recent.w ? recent.c / (recent.c + recent.w) : null)}</p>
          <p className="text-xs text-slate-500">14 derniers jours</p>
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Activité (14 jours)</h2>
          <p className="flex gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-green-500" /> justes</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-red-300" /> à revoir</span>
          </p>
        </div>
        <div className="grid items-end gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
          {days.map((d) => (
            <div key={d.key} className="flex flex-col items-center gap-1" title={`${d.label} : ${d.correct} justes, ${d.wrong} à revoir`}>
              <div className="flex h-24 w-full flex-col justify-end overflow-hidden rounded bg-slate-100">
                <div className="bg-red-300" style={{ height: `${(d.wrong / max) * 100}%` }} />
                <div className="bg-green-500" style={{ height: `${(d.correct / max) * 100}%` }} />
              </div>
              <span className="text-[10px] text-slate-500">{d.label.split(" ")[0]}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Par parcours</h2>
        {decks.length === 0 ? (
          <p className="card text-slate-600">Aucun parcours pour l&apos;instant.</p>
        ) : (
          <ul className="space-y-3">
            {decks.map((d) => {
              const total = d.questions.length;
              const anchored = d.questions.filter((q) => (streakById.get(q.id) ?? 0) >= d.anchorThreshold).length;
              const seen = d.questions.filter((q) => streakById.has(q.id)).length;
              const agg = d.questions.reduce(
                (a, q) => {
                  const e = logsByQuestion.get(q.id);
                  return e ? { c: a.c + e.c, n: a.n + e.n } : a;
                },
                { c: 0, n: 0 },
              );
              return (
                <li key={d.id} className="card space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/eleve/parcours/${d.id}`} className="font-semibold hover:text-brand-600">{d.title}</Link>
                    <span className="text-sm text-slate-600">
                      {anchored} / {total} ancrées · {seen} vues · réussite {percent(agg.n ? agg.c / agg.n : null)}
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-slate-200">
                    <div className="bg-green-500" style={{ width: `${total ? (anchored / total) * 100 : 0}%` }} />
                    <div className="bg-brand-100" style={{ width: `${total ? ((seen - anchored) / total) * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
