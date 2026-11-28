"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { gradeExam, type ExamResult } from "@/app/actions/exam";
import type { PublicQuestion, SubmittedAnswer } from "@/lib/questions";
import { TYPE_LABELS } from "@/lib/questions";
import { AnswerForm } from "./answer-form";

const LIMITS = [0, 10, 20, 30, 60];

function clock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function ExamSession({ deckId, questions }: { deckId: string; questions: PublicQuestion[] }) {
  const [limit, setLimit] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const answers = useRef(new Map<string, SubmittedAnswer>());

  const finish = useCallback(() => {
    startTransition(async () => {
      try {
        const payload = [...answers.current].map(([questionId, answer]) => ({ questionId, answer }));
        setResult(await gradeExam(deckId, questions.map((q) => q.id), payload));
      } catch {
        setError("La correction a échoué. Réessayez.");
      }
    });
  }, [deckId, questions]);

  useEffect(() => {
    if (startedAt === null || result) return;
    const t = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 500);
    return () => clearInterval(t);
  }, [startedAt, result]);

  const timeUp = limit > 0 && elapsed >= limit * 60;
  useEffect(() => {
    if (timeUp && !result && !pending) finish();
  }, [timeUp, result, pending, finish]);

  if (result) return <ExamReport deckId={deckId} result={result} elapsed={elapsed} timeUp={timeUp} />;

  if (startedAt === null) {
    return (
      <div className="card space-y-4">
        <p>
          {questions.length} question{questions.length > 1 ? "s" : ""}, dans un ordre aléatoire. Vous ne verrez la
          correction qu&apos;à la fin, comme à un vrai examen.
        </p>
        <p className="text-sm text-slate-600">
          Ce mode n&apos;est pas enregistré et ne modifie pas votre planning de révision.
        </p>
        <fieldset>
          <legend className="label">Limite de temps</legend>
          <div className="flex flex-wrap gap-2">
            {LIMITS.map((m) => (
              <label
                key={m}
                className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
              >
                <input type="radio" name="limit" className="sr-only" checked={limit === m} onChange={() => setLimit(m)} />
                {m === 0 ? "Aucune" : `${m} min`}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn-primary" onClick={() => setStartedAt(Date.now())}>Commencer l&apos;examen</button>
      </div>
    );
  }

  const q = questions[index];
  const last = index === questions.length - 1;
  const advance = () => (last ? finish() : setIndex((i) => i + 1));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          {TYPE_LABELS[q.type]} · {index + 1} / {questions.length}
        </span>
        <span className={`font-mono ${limit && limit * 60 - elapsed < 60 ? "font-bold text-red-600" : ""}`} aria-live="off">
          ⏱ {limit ? clock(limit * 60 - elapsed) : clock(elapsed)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-brand-500" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <AnswerForm
        key={q.id}
        q={q}
        disabled={pending}
        onSubmit={(a) => {
          answers.current.set(q.id, a);
          advance();
        }}
      />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary" onClick={advance} disabled={pending}>
          {last ? "Passer et terminer" : "Passer"}
        </button>
        {!last && (
          <button
            className="btn-secondary"
            disabled={pending}
            onClick={() => {
              if (confirm("Terminer maintenant ? Les questions restantes compteront comme non répondues.")) finish();
            }}
          >
            Terminer maintenant
          </button>
        )}
      </div>
    </div>
  );
}

function ExamReport({ deckId, result, elapsed, timeUp }: { deckId: string; result: ExamResult; elapsed: number; timeUp: boolean }) {
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  return (
    <div className="space-y-4">
      <div className="card space-y-2 text-center">
        {timeUp && <p className="text-sm font-medium text-red-700">Temps écoulé !</p>}
        <p className="text-4xl font-bold text-brand-600">
          {result.score} / {result.total}
        </p>
        <p className="text-slate-600">
          {pct} % · en {clock(elapsed)}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link href={`/eleve/parcours/${deckId}`} className="btn-primary">Réviser ce parcours</Link>
          <button className="btn-secondary" onClick={() => location.reload()}>Recommencer l&apos;examen</button>
        </div>
      </div>
      <ol className="space-y-2">
        {result.items.map((item, i) => (
          <li
            key={item.questionId}
            className={`card space-y-1 p-4 ${item.correct ? "border-green-200" : "border-red-200"}`}
          >
            <p className="flex gap-2">
              <span aria-hidden>{item.correct ? "✅" : "❌"}</span>
              <span>
                <span className="text-slate-500">{i + 1}.</span> {item.summary}
              </span>
            </p>
            {!item.answered && <p className="text-sm text-slate-500">Non répondue.</p>}
            {item.expected && (
              <p className="text-sm">
                Réponse attendue : <strong>{item.expected}</strong>
              </p>
            )}
            {!item.correct && item.explanation && <p className="text-sm text-slate-600">{item.explanation}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
