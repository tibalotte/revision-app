"use client";

import { useState } from "react";
import {
  describeExpected,
  gradeSubmitted,
  TYPE_LABELS,
  toPublicQuestion,
  type QuestionInput,
  type SubmittedAnswer,
} from "@/lib/questions";
import { AnswerForm, Feedback } from "./answer-form";

export type PlayerQuestion = QuestionInput & { id: string };

/** Teacher preview: graded locally, nothing recorded. Students use the server-graded ReviewSession. */
export function PracticePlayer({ questions }: { questions: PlayerQuestion[] }) {
  const [queue, setQueue] = useState(questions);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<boolean | null>(null);

  if (queue.length === 0) return <p className="card text-slate-600">Ce parcours ne contient aucune question.</p>;

  const restart = (list: PlayerQuestion[]) => {
    setQueue(list);
    setIndex(0);
    setResults({});
    setFeedback(null);
  };

  if (index >= queue.length) {
    const missed = queue.filter((q) => results[q.id] === false);
    return (
      <div className="card space-y-4 text-center">
        <p className="text-sm text-slate-600">Terminé !</p>
        <p className="text-4xl font-bold text-brand-600">
          {queue.length - missed.length} / {queue.length}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {missed.length > 0 && (
            <button className="btn-primary" onClick={() => restart(missed)}>
              {missed.length > 1 ? `Revoir les ${missed.length} erreurs` : "Revoir l'erreur"}
            </button>
          )}
          <button className="btn-secondary" onClick={() => restart(questions)}>Tout recommencer</button>
        </div>
      </div>
    );
  }

  const q = queue[index];
  // Identity "shuffle" is replaced by a rotation so matching items are not shown in answer order.
  const rotate = <T,>(a: T[]) => (a.length > 1 ? [...a.slice(1), a[0]] : a);
  const publicQ = toPublicQuestion(q.id, q, rotate);
  const onSubmit = (a: SubmittedAnswer) => {
    const ok = gradeSubmitted(q, a);
    setResults((r) => ({ ...r, [q.id]: ok }));
    setFeedback(ok);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>{TYPE_LABELS[q.type]}</span>
        <span>
          Question {index + 1} / {queue.length}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-brand-500 transition-all" style={{ width: `${(index / queue.length) * 100}%` }} />
      </div>
      <AnswerForm key={`${q.id}-${index}`} q={publicQ} disabled={feedback !== null} onSubmit={onSubmit} />
      {feedback !== null && (
        <Feedback
          correct={feedback}
          expected={describeExpected(q)}
          explanation={q.explanation}
          nextLabel={index + 1 < queue.length ? "Question suivante" : "Voir le résultat"}
          onNext={() => {
            setFeedback(null);
            setIndex((i) => i + 1);
          }}
        />
      )}
    </div>
  );
}
