"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { saveQuestion } from "@/app/actions/decks";
import { FormError } from "@/components/form-error";
import { parseCloze, TYPE_HELP, TYPE_LABELS, type QuestionInput } from "@/lib/questions";

type Props = { deckId: string; questionId: string | null; initial: QuestionInput };

export function QuestionEditor({ deckId, questionId, initial }: Props) {
  const [q, setQ] = useState<QuestionInput>(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // Helper that keeps the discriminated union intact while editing `data`.
  const setData = <T extends QuestionInput>(data: T["data"]) => setQ((prev) => ({ ...prev, data }) as QuestionInput);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const res = await saveQuestion(deckId, questionId, JSON.stringify(q));
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      <div>
        <p className="text-sm font-semibold text-brand-600">{TYPE_LABELS[q.type]}</p>
        <p className="text-sm text-slate-600">{TYPE_HELP[q.type]}</p>
      </div>

      <div>
        <label htmlFor="prompt" className="label">
          {q.type === "FLASHCARD" ? "Recto" : q.type === "CLOZE" ? "Texte à trous" : "Énoncé"}
        </label>
        <textarea
          id="prompt"
          className="input"
          rows={q.type === "CLOZE" ? 5 : 3}
          value={q.prompt}
          onChange={(e) => setQ({ ...q, prompt: e.target.value })}
          placeholder={q.type === "CLOZE" ? "La photosynthèse produit de l'{{oxygène|O2}}." : undefined}
          required
        />
      </div>

      {q.type === "MCQ" && (
        <fieldset className="space-y-2">
          <legend className="label">Propositions (cochez les bonnes réponses)</legend>
          {q.data.choices.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="checkbox"
                aria-label={`Proposition ${i + 1} correcte`}
                checked={c.correct}
                onChange={(e) =>
                  setData({ choices: q.data.choices.map((x, j) => (j === i ? { ...x, correct: e.target.checked } : x)) })
                }
                className="size-5"
              />
              <input
                className="input"
                aria-label={`Proposition ${i + 1}`}
                value={c.text}
                onChange={(e) =>
                  setData({ choices: q.data.choices.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })
                }
              />
              <RemoveButton
                disabled={q.data.choices.length <= 2}
                onClick={() => setData({ choices: q.data.choices.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          {q.data.choices.length < 8 && (
            <AddButton onClick={() => setData({ choices: [...q.data.choices, { text: "", correct: false }] })}>
              Ajouter une proposition
            </AddButton>
          )}
        </fieldset>
      )}

      {q.type === "FLASHCARD" && (
        <div>
          <label htmlFor="back" className="label">Verso</label>
          <textarea id="back" className="input" rows={3} value={q.data.back} onChange={(e) => setData({ back: e.target.value })} />
        </div>
      )}

      {q.type === "OPEN" && (
        <fieldset className="space-y-2">
          <legend className="label">Réponses acceptées</legend>
          {q.data.acceptedAnswers.map((a, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input"
                aria-label={`Réponse acceptée ${i + 1}`}
                value={a}
                onChange={(e) =>
                  setData({ acceptedAnswers: q.data.acceptedAnswers.map((x, j) => (j === i ? e.target.value : x)) })
                }
              />
              <RemoveButton
                disabled={q.data.acceptedAnswers.length <= 1}
                onClick={() => setData({ acceptedAnswers: q.data.acceptedAnswers.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          {q.data.acceptedAnswers.length < 10 && (
            <AddButton onClick={() => setData({ acceptedAnswers: [...q.data.acceptedAnswers, ""] })}>
              Ajouter une variante
            </AddButton>
          )}
        </fieldset>
      )}

      {q.type === "CLOZE" && <ClozePreview source={q.prompt} />}

      {q.type === "MATCHING" && (
        <fieldset className="space-y-2">
          <legend className="label">Paires à associer</legend>
          {q.data.pairs.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input"
                aria-label={`Paire ${i + 1}, gauche`}
                value={p.left}
                onChange={(e) =>
                  setData({ pairs: q.data.pairs.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })
                }
              />
              <span aria-hidden className="text-slate-400">↔</span>
              <input
                className="input"
                aria-label={`Paire ${i + 1}, droite`}
                value={p.right}
                onChange={(e) =>
                  setData({ pairs: q.data.pairs.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })
                }
              />
              <RemoveButton
                disabled={q.data.pairs.length <= 2}
                onClick={() => setData({ pairs: q.data.pairs.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          {q.data.pairs.length < 10 && (
            <AddButton onClick={() => setData({ pairs: [...q.data.pairs, { left: "", right: "" }] })}>
              Ajouter une paire
            </AddButton>
          )}
        </fieldset>
      )}

      <div>
        <label htmlFor="explanation" className="label">Explication affichée après la réponse (facultatif)</label>
        <textarea
          id="explanation"
          className="input"
          rows={2}
          value={q.explanation ?? ""}
          onChange={(e) => setQ({ ...q, explanation: e.target.value })}
        />
      </div>

      <FormError message={error} />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer la question"}
        </button>
        <Link href={`/enseignant/parcours/${deckId}`} className="btn-secondary">Annuler</Link>
      </div>
    </form>
  );
}

function ClozePreview({ source }: { source: string }) {
  const { parts, blanks } = parseCloze(source);
  if (blanks.length === 0) {
    return <p className="text-sm text-slate-500">Aucun trou pour l&apos;instant. Exemple : Paris est la capitale de la {"{{France}}"}.</p>;
  }
  return (
    <div className="rounded-lg bg-slate-50 p-3 text-sm">
      <p className="mb-1 font-medium text-slate-700">Aperçu ({blanks.length} trou{blanks.length > 1 ? "s" : ""})</p>
      <p>
        {parts.map((p, i) => (
          <span key={i}>
            {p}
            {i < blanks.length && (
              <span className="mx-1 rounded bg-brand-100 px-2 py-0.5 font-medium text-brand-700">
                {blanks[i].join(" / ") || "?"}
              </span>
            )}
          </span>
        ))}
      </p>
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="text-sm font-semibold text-brand-600 hover:underline">
      + {children}
    </button>
  );
}

function RemoveButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Supprimer"
      className="btn-secondary shrink-0 px-3 disabled:invisible"
    >
      ✕
    </button>
  );
}
