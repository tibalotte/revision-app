"use client";

import { useState } from "react";
import { gradeAnswer, parseCloze, TYPE_LABELS, type Answer, type QuestionInput } from "@/lib/questions";

export type PlayerQuestion = QuestionInput & {
  id: string;
  /** For MATCHING: display order of the right-hand items (indexes into pairs), shuffled on the server. */
  rightOrder?: number[];
};

type Result = { id: string; correct: boolean };

/**
 * Free-practice player: one question at a time, immediate feedback, score at the end.
 * Nothing is recorded yet — spaced-repetition tracking comes in step 3.
 */
export function PracticePlayer({ questions }: { questions: PlayerQuestion[] }) {
  const [queue, setQueue] = useState(questions);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [feedback, setFeedback] = useState<boolean | null>(null);

  if (queue.length === 0) return <p className="card text-slate-600">Ce parcours ne contient aucune question.</p>;

  if (index >= queue.length) {
    const good = results.filter((r) => r.correct).length;
    const missed = queue.filter((q) => results.some((r) => r.id === q.id && !r.correct));
    const restart = (list: PlayerQuestion[]) => {
      setQueue(list);
      setIndex(0);
      setResults([]);
      setFeedback(null);
    };
    return (
      <div className="card space-y-4 text-center">
        <p className="text-sm text-slate-600">Terminé !</p>
        <p className="text-4xl font-bold text-brand-600">
          {good} / {queue.length}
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
  const onAnswered = (correct: boolean) => {
    setFeedback(correct);
    setResults((r) => [...r, { id: q.id, correct }]);
  };
  const next = () => {
    setFeedback(null);
    setIndex((i) => i + 1);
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
      {/* key resets the per-question state when moving on */}
      <QuestionCard key={`${q.id}-${index}`} q={q} onAnswered={onAnswered} answered={feedback !== null} />
      {feedback !== null && (
        <div className={`card space-y-2 ${feedback ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
          <p className={`font-semibold ${feedback ? "text-green-800" : "text-red-800"}`}>
            {feedback ? "Bonne réponse !" : "Pas tout à fait."}
          </p>
          {!feedback && <CorrectAnswer q={q} />}
          {q.explanation && <p className="text-sm text-slate-700">{q.explanation}</p>}
          <button className="btn-primary" onClick={next} autoFocus>
            {index + 1 < queue.length ? "Question suivante" : "Voir le résultat"}
          </button>
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  q,
  onAnswered,
  answered,
}: {
  q: PlayerQuestion;
  onAnswered: (correct: boolean) => void;
  answered: boolean;
}) {
  const submit = (a: Answer) => onAnswered(gradeAnswer(q, a));
  switch (q.type) {
    case "MCQ":
      return <McqCard q={q} answered={answered} submit={submit} />;
    case "FLASHCARD":
      return <FlashcardCard q={q} answered={answered} submit={submit} />;
    case "OPEN":
      return <OpenCard q={q} answered={answered} submit={submit} />;
    case "CLOZE":
      return <ClozeCard q={q} answered={answered} submit={submit} />;
    case "MATCHING":
      return <MatchingCard q={q} answered={answered} submit={submit} />;
  }
}

type CardProps<T extends QuestionInput["type"]> = {
  q: Extract<PlayerQuestion, { type: T }>;
  answered: boolean;
  submit: (a: Answer) => void;
};

function Prompt({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap text-lg font-medium">{text}</p>;
}

function McqCard({ q, answered, submit }: CardProps<"MCQ">) {
  const [selected, setSelected] = useState<number[]>([]);
  const multiple = q.data.choices.filter((c) => c.correct).length > 1;
  const toggle = (i: number) =>
    setSelected((s) => (multiple ? (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]) : [i]));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ type: "MCQ", selected });
      }}
    >
      <Prompt text={q.prompt} />
      {multiple && <p className="text-sm text-slate-500">Plusieurs réponses possibles.</p>}
      <div className="space-y-2">
        {q.data.choices.map((c, i) => {
          const reveal = answered && (c.correct || selected.includes(i));
          return (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 ${
                reveal ? (c.correct ? "border-green-400 bg-green-50" : "border-red-300 bg-red-50") : "border-slate-300"
              } has-[:checked]:border-brand-500`}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name="choice"
                checked={selected.includes(i)}
                onChange={() => toggle(i)}
                disabled={answered}
              />
              <span>{c.text}</span>
            </label>
          );
        })}
      </div>
      {!answered && (
        <button className="btn-primary" disabled={selected.length === 0}>Valider</button>
      )}
    </form>
  );
}

function FlashcardCard({ q, answered, submit }: CardProps<"FLASHCARD">) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="card space-y-4">
      <Prompt text={q.prompt} />
      {flipped ? (
        <>
          <p className="whitespace-pre-wrap rounded-lg bg-brand-50 p-3">{q.data.back}</p>
          {!answered && (
            <div className="flex gap-2">
              <button className="btn-primary" onClick={() => submit({ type: "FLASHCARD", known: true })}>Je savais</button>
              <button className="btn-secondary" onClick={() => submit({ type: "FLASHCARD", known: false })}>
                Je ne savais pas
              </button>
            </div>
          )}
        </>
      ) : (
        <button className="btn-primary" onClick={() => setFlipped(true)}>Retourner la carte</button>
      )}
    </div>
  );
}

function OpenCard({ q, answered, submit }: CardProps<"OPEN">) {
  const [text, setText] = useState("");
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ type: "OPEN", text });
      }}
    >
      <Prompt text={q.prompt} />
      <input
        className="input"
        aria-label="Votre réponse"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={answered}
        autoFocus
        autoComplete="off"
      />
      {!answered && <button className="btn-primary" disabled={!text.trim()}>Valider</button>}
    </form>
  );
}

function ClozeCard({ q, answered, submit }: CardProps<"CLOZE">) {
  const { parts, blanks } = parseCloze(q.prompt);
  const [values, setValues] = useState<string[]>(() => blanks.map(() => ""));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ type: "CLOZE", blanks: values });
      }}
    >
      <p className="text-lg leading-loose">
        {parts.map((p, i) => (
          <span key={i}>
            <span className="whitespace-pre-wrap">{p}</span>
            {i < blanks.length && (
              <input
                aria-label={`Trou ${i + 1}`}
                className="mx-1 w-32 rounded border-b-2 border-brand-500 bg-brand-50 px-2 py-0.5 text-base outline-none"
                value={values[i]}
                onChange={(e) => setValues((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
                disabled={answered}
                autoComplete="off"
              />
            )}
          </span>
        ))}
      </p>
      {!answered && <button className="btn-primary" disabled={values.some((v) => !v.trim())}>Valider</button>}
    </form>
  );
}

function MatchingCard({ q, answered, submit }: CardProps<"MATCHING">) {
  const order = q.rightOrder ?? q.data.pairs.map((_, i) => i);
  const [choice, setChoice] = useState<(number | null)[]>(() => q.data.pairs.map(() => null));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ type: "MATCHING", rightForLeft: choice.map((c) => c ?? -1) });
      }}
    >
      <Prompt text={q.prompt} />
      <div className="space-y-2">
        {q.data.pairs.map((p, i) => (
          <div key={i} className="grid gap-1 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-2">
            <span className="rounded-lg bg-slate-100 px-3 py-2 font-medium">{p.left}</span>
            <span aria-hidden className="hidden text-slate-400 sm:inline">→</span>
            <select
              aria-label={`Associer à « ${p.left} »`}
              className="input"
              value={choice[i] ?? ""}
              onChange={(e) =>
                setChoice((c) => c.map((x, j) => (j === i ? (e.target.value === "" ? null : Number(e.target.value)) : x)))
              }
              disabled={answered}
            >
              <option value="">Choisir…</option>
              {order.map((r) => (
                <option key={r} value={r}>
                  {q.data.pairs[r].right}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      {!answered && <button className="btn-primary" disabled={choice.some((c) => c === null)}>Valider</button>}
    </form>
  );
}

function CorrectAnswer({ q }: { q: PlayerQuestion }) {
  let text: string;
  switch (q.type) {
    case "MCQ":
      text = q.data.choices.filter((c) => c.correct).map((c) => c.text).join(" ; ");
      break;
    case "FLASHCARD":
      return null;
    case "OPEN":
      text = q.data.acceptedAnswers[0];
      break;
    case "CLOZE":
      text = parseCloze(q.prompt).blanks.map((b) => b[0]).join(" ; ");
      break;
    case "MATCHING":
      text = q.data.pairs.map((p) => `${p.left} → ${p.right}`).join(" ; ");
      break;
  }
  return (
    <p className="text-sm text-slate-800">
      Réponse attendue : <strong>{text}</strong>
    </p>
  );
}
