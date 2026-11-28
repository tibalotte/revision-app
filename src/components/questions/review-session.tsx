"use client";

import { useState, useTransition } from "react";
import { nextQuestion, submitReview, type NextResult, type SubmitResult } from "@/app/actions/review";
import { TYPE_LABELS, type SubmittedAnswer } from "@/lib/questions";
import type { DeckProgress } from "@/lib/review-service";
import { formatDate, formatFromNow } from "@/lib/format";
import { AnswerForm, Feedback } from "./answer-form";

const SESSION_SIZE = 20;

export function ReviewSession({ deckId, initial }: { deckId: string; initial: NextResult }) {
  const [question, setQuestion] = useState(initial.question);
  const [progress, setProgress] = useState(initial.progress);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [stats, setStats] = useState({ answered: 0, correct: 0 });
  const [ahead, setAhead] = useState(false);
  // Incremented when a new question is shown; keys the answer form so it resets only then.
  const [turn, setTurn] = useState(0);
  const [finished, setFinished] = useState(initial.question === null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<void>) =>
    startTransition(async () => {
      setError(undefined);
      try {
        await fn();
      } catch {
        setError("Une erreur est survenue. Réessayez.");
      }
    });

  const submit = (a: SubmittedAnswer) =>
    run(async () => {
      const r = await submitReview(deckId, question!.id, a);
      setResult(r);
      setProgress(r.progress);
      setStats((s) => ({ answered: s.answered + 1, correct: s.correct + (r.correct ? 1 : 0) }));
    });

  const next = (opts?: { ahead?: boolean; reset?: boolean }) =>
    run(async () => {
      const useAhead = opts?.ahead ?? ahead;
      if (!opts?.reset && stats.answered >= SESSION_SIZE) {
        setFinished(true);
        setResult(null);
        return;
      }
      const r = await nextQuestion(deckId, question?.id ?? null, useAhead);
      setResult(null);
      setProgress(r.progress);
      setQuestion(r.question);
      setTurn((t) => t + 1);
      setAhead(useAhead);
      if (opts?.reset) setStats({ answered: 0, correct: 0 });
      setFinished(r.question === null);
    });

  return (
    <div className="space-y-4">
      <ProgressPanel progress={progress} />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {finished || !question ? (
        <Summary
          progress={progress}
          stats={stats}
          pending={pending}
          onContinue={() => next({ reset: true, ahead: false })}
          onAhead={() => next({ reset: true, ahead: true })}
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>{TYPE_LABELS[question.type]}</span>
            <span>
              {ahead ? "Entraînement en avance · " : ""}
              {stats.answered + (result ? 0 : 1)} / {SESSION_SIZE}
            </span>
          </div>
          <AnswerForm key={turn} q={question} disabled={pending || result !== null} onSubmit={submit} />
          {result && (
            <Feedback
              correct={result.correct}
              expected={result.expected}
              explanation={result.explanation}
              extra={
                result.anchored ? (
                  <p className="text-sm font-medium text-green-800">⚓ Question ancrée !</p>
                ) : result.correct ? (
                  <p className="text-sm text-slate-600">
                    {result.streak} / {progress.threshold} bonnes réponses d&apos;affilée pour l&apos;ancrer.
                  </p>
                ) : (
                  <p className="text-sm text-slate-600">Cette question reviendra bientôt.</p>
                )
              }
              nextLabel={pending ? "…" : "Continuer"}
              onNext={() => next()}
            />
          )}
        </>
      )}
    </div>
  );
}

function ProgressPanel({ progress }: { progress: DeckProgress }) {
  const pct = progress.total ? Math.round((progress.anchored / progress.total) * 100) : 0;
  return (
    <div className="card space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">
          {progress.anchored} / {progress.total} questions ancrées
        </span>
        {progress.deadline && <span className="text-slate-600">Échéance : {formatDate(progress.deadline)}</span>}
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Questions ancrées"
      >
        <div className="h-full bg-green-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-slate-500">
        {progress.dueNow} à revoir · {progress.fresh} nouvelle{progress.fresh > 1 ? "s" : ""}
      </p>
    </div>
  );
}

function Summary({
  progress,
  stats,
  pending,
  onContinue,
  onAhead,
}: {
  progress: DeckProgress;
  stats: { answered: number; correct: number };
  pending: boolean;
  onContinue: () => void;
  onAhead: () => void;
}) {
  const remaining = progress.dueNow + progress.fresh;
  const reviewed = progress.total - progress.fresh;
  return (
    <div className="card space-y-4 text-center">
      {stats.answered > 0 && (
        <p className="text-lg">
          Session terminée : <strong>{stats.correct} / {stats.answered}</strong> bonnes réponses.
        </p>
      )}
      {remaining > 0 ? (
        <>
          <p className="text-slate-600">Il reste {remaining} question{remaining > 1 ? "s" : ""} à travailler aujourd&apos;hui.</p>
          <button className="btn-primary" onClick={onContinue} disabled={pending}>Continuer à réviser</button>
        </>
      ) : (
        <>
          <p className="text-2xl">🎉</p>
          <p className="font-medium">Rien à réviser pour l&apos;instant.</p>
          {progress.nextDue && (
            <p className="text-slate-600">Prochaine révision {formatFromNow(progress.nextDue)}.</p>
          )}
          {reviewed > 0 && (
            <button className="btn-secondary" onClick={onAhead} disabled={pending}>
              S&apos;entraîner en avance
            </button>
          )}
        </>
      )}
    </div>
  );
}
