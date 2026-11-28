"use client";

import { useState } from "react";
import type { PublicQuestion, SubmittedAnswer } from "@/lib/questions";

type Props<T extends PublicQuestion["type"]> = {
  q: Extract<PublicQuestion, { type: T }>;
  disabled: boolean;
  onSubmit: (a: SubmittedAnswer) => void;
};

/** Renders the answer UI for a question that carries no answers (graded elsewhere). */
export function AnswerForm({ q, disabled, onSubmit }: { q: PublicQuestion; disabled: boolean; onSubmit: (a: SubmittedAnswer) => void }) {
  switch (q.type) {
    case "MCQ":
      return <Mcq q={q} disabled={disabled} onSubmit={onSubmit} />;
    case "FLASHCARD":
      return <Flashcard q={q} disabled={disabled} onSubmit={onSubmit} />;
    case "OPEN":
      return <Open q={q} disabled={disabled} onSubmit={onSubmit} />;
    case "CLOZE":
      return <Cloze q={q} disabled={disabled} onSubmit={onSubmit} />;
    case "MATCHING":
      return <Matching q={q} disabled={disabled} onSubmit={onSubmit} />;
  }
}

function Prompt({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap text-lg font-medium">{text}</p>;
}

function Mcq({ q, disabled, onSubmit }: Props<"MCQ">) {
  const [selected, setSelected] = useState<number[]>([]);
  const toggle = (i: number) =>
    setSelected((s) => (q.multiple ? (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]) : [i]));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ type: "MCQ", selected });
      }}
    >
      <Prompt text={q.prompt} />
      {q.multiple && <p className="text-sm text-slate-500">Plusieurs réponses possibles.</p>}
      <div className="space-y-2">
        {q.choices.map((c, i) => (
          <label
            key={i}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-3 py-2 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
          >
            <input
              type={q.multiple ? "checkbox" : "radio"}
              name="choice"
              checked={selected.includes(i)}
              onChange={() => toggle(i)}
              disabled={disabled}
            />
            <span>{c}</span>
          </label>
        ))}
      </div>
      {!disabled && <button className="btn-primary" disabled={selected.length === 0}>Valider</button>}
    </form>
  );
}

function Flashcard({ q, disabled, onSubmit }: Props<"FLASHCARD">) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="card space-y-4">
      <Prompt text={q.prompt} />
      {flipped ? (
        <>
          <p className="whitespace-pre-wrap rounded-lg bg-brand-50 p-3">{q.back}</p>
          {!disabled && (
            <div className="flex gap-2">
              <button className="btn-primary" onClick={() => onSubmit({ type: "FLASHCARD", known: true })}>Je savais</button>
              <button className="btn-secondary" onClick={() => onSubmit({ type: "FLASHCARD", known: false })}>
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

function Open({ q, disabled, onSubmit }: Props<"OPEN">) {
  const [text, setText] = useState("");
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ type: "OPEN", text });
      }}
    >
      <Prompt text={q.prompt} />
      <input
        className="input"
        aria-label="Votre réponse"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={disabled}
        autoFocus
        autoComplete="off"
      />
      {!disabled && <button className="btn-primary" disabled={!text.trim()}>Valider</button>}
    </form>
  );
}

function Cloze({ q, disabled, onSubmit }: Props<"CLOZE">) {
  const blanks = q.parts.length - 1;
  const [values, setValues] = useState<string[]>(() => Array.from({ length: blanks }, () => ""));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ type: "CLOZE", blanks: values });
      }}
    >
      <p className="text-sm text-slate-500">Complétez le texte.</p>
      <p className="text-lg leading-loose">
        {q.parts.map((p, i) => (
          <span key={i}>
            <span className="whitespace-pre-wrap">{p}</span>
            {i < blanks && (
              <input
                aria-label={`Trou ${i + 1}`}
                className="mx-1 w-32 rounded border-b-2 border-brand-500 bg-brand-50 px-2 py-0.5 text-base outline-none"
                value={values[i]}
                onChange={(e) => setValues((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
                disabled={disabled}
                autoComplete="off"
              />
            )}
          </span>
        ))}
      </p>
      {!disabled && <button className="btn-primary" disabled={values.some((v) => !v.trim())}>Valider</button>}
    </form>
  );
}

function Matching({ q, disabled, onSubmit }: Props<"MATCHING">) {
  const [chosen, setChosen] = useState<string[]>(() => q.lefts.map(() => ""));
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ type: "MATCHING", chosen });
      }}
    >
      <Prompt text={q.prompt} />
      <div className="space-y-2">
        {q.lefts.map((left, i) => (
          <div key={i} className="grid gap-1 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-2">
            <span className="rounded-lg bg-slate-100 px-3 py-2 font-medium">{left}</span>
            <span aria-hidden className="hidden text-slate-400 sm:inline">→</span>
            <select
              aria-label={`Associer à « ${left} »`}
              className="input"
              value={chosen[i]}
              onChange={(e) => setChosen((c) => c.map((x, j) => (j === i ? e.target.value : x)))}
              disabled={disabled}
            >
              <option value="">Choisir…</option>
              {q.rights.map((r, k) => (
                <option key={k} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      {!disabled && <button className="btn-primary" disabled={chosen.some((c) => !c)}>Valider</button>}
    </form>
  );
}

export function Feedback({
  correct,
  expected,
  explanation,
  extra,
  nextLabel,
  onNext,
}: {
  correct: boolean;
  expected: string | null;
  explanation: string | null | undefined;
  extra?: React.ReactNode;
  nextLabel: string;
  onNext: () => void;
}) {
  return (
    <div className={`card space-y-2 ${correct ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
      <p className={`font-semibold ${correct ? "text-green-800" : "text-red-800"}`}>
        {correct ? "Bonne réponse !" : "Pas tout à fait."}
      </p>
      {!correct && expected && (
        <p className="text-sm text-slate-800">
          Réponse attendue : <strong>{expected}</strong>
        </p>
      )}
      {explanation && <p className="text-sm text-slate-700">{explanation}</p>}
      {extra}
      <button className="btn-primary" onClick={onNext} autoFocus>
        {nextLabel}
      </button>
    </div>
  );
}
