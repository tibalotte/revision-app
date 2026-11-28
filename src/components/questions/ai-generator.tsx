"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addProposedQuestions, proposeQuestions } from "@/app/actions/ai";
import { FormError } from "@/components/form-error";
import { describeExpected, QUESTION_TYPES, summarizePrompt, TYPE_LABELS, type QuestionInput, type QuestionType } from "@/lib/questions";

const DEFAULT_TYPES: QuestionType[] = ["MCQ", "FLASHCARD", "OPEN", "CLOZE"];

export function AiGenerator({ deckId, remaining }: { deckId: string; remaining: number }) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [types, setTypes] = useState<QuestionType[]>(DEFAULT_TYPES);
  const [count, setCount] = useState(10);
  const [notes, setNotes] = useState("");
  const [proposals, setProposals] = useState<QuestionInput[] | null>(null);
  const [kept, setKept] = useState<boolean[]>([]);
  const [dropped, setDropped] = useState(0);
  const [left, setLeft] = useState(remaining);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const generate = () =>
    startTransition(async () => {
      setError(undefined);
      const r = await proposeQuestions(deckId, { content, types, count, notes });
      if (r.remaining !== undefined) setLeft(r.remaining);
      if (r.error || !r.questions) {
        setError(r.error ?? "Erreur inconnue.");
        return;
      }
      setProposals(r.questions);
      setKept(r.questions.map(() => true));
      setDropped(r.dropped ?? 0);
    });

  const add = () =>
    startTransition(async () => {
      setError(undefined);
      const selected = proposals!.filter((_, i) => kept[i]);
      const r = await addProposedQuestions(deckId, selected);
      if (r.error) {
        setError(r.error);
        return;
      }
      router.push(`/enseignant/parcours/${deckId}`);
    });

  if (proposals) {
    const n = kept.filter(Boolean).length;
    return (
      <div className="space-y-4">
        <div className="card space-y-1">
          <p className="font-medium">
            {proposals.length} question{proposals.length > 1 ? "s" : ""} proposée{proposals.length > 1 ? "s" : ""}.
            Décochez celles que vous ne voulez pas garder.
          </p>
          {dropped > 0 && (
            <p className="text-sm text-slate-500">{dropped} proposition(s) mal formée(s) ont été écartées automatiquement.</p>
          )}
          <p className="text-sm text-amber-700">
            Vérifiez chaque question : l&apos;IA peut se tromper. Vous pourrez les modifier ensuite dans le parcours.
          </p>
        </div>
        <ul className="space-y-2">
          {proposals.map((q, i) => (
            <li key={i}>
              <label className={`card flex cursor-pointer gap-3 p-4 ${kept[i] ? "border-brand-500" : "opacity-60"}`}>
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0"
                  checked={kept[i]}
                  onChange={(e) => setKept((k) => k.map((x, j) => (j === i ? e.target.checked : x)))}
                  aria-label={`Garder la question ${i + 1}`}
                />
                <ProposalPreview q={q} />
              </label>
            </li>
          ))}
        </ul>
        <FormError message={error} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={add} disabled={pending || n === 0}>
            {pending ? "Ajout…" : `Ajouter ${n} question${n > 1 ? "s" : ""} au parcours`}
          </button>
          <button className="btn-secondary" onClick={() => setProposals(null)} disabled={pending}>
            Recommencer
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        generate();
      }}
    >
      <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        <strong>Confidentialité :</strong> le texte est envoyé à Anthropic (fournisseur de l&apos;IA, hors Québec) pour
        générer les questions. Ne collez <strong>aucun renseignement personnel</strong> (noms ou résultats d&apos;élèves,
        coordonnées…), seulement du contenu de cours.
      </div>
      <div>
        <label htmlFor="content" className="label">Contenu du cours</label>
        <textarea
          id="content"
          className="input font-mono text-sm"
          rows={12}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Collez ici un extrait de votre cours (notes, chapitre, résumé…)"
          required
        />
        <p className="mt-1 text-xs text-slate-500">{content.length.toLocaleString("fr-CA")} / 40 000 caractères</p>
      </div>
      <fieldset>
        <legend className="label">Types de questions</legend>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((t) => (
            <label
              key={t}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
            >
              <input
                type="checkbox"
                checked={types.includes(t)}
                onChange={(e) => setTypes((ts) => (e.target.checked ? [...ts, t] : ts.filter((x) => x !== t)))}
              />
              {TYPE_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div>
          <label htmlFor="count" className="label">Nombre</label>
          <select id="count" className="input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[3, 5, 10, 15].map((n) => (
              <option key={n} value={n}>
                {n} questions
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="notes" className="label">Précisions (facultatif)</label>
          <input
            id="notes"
            className="input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
            placeholder="ex. niveau secondaire 3, insister sur les dates"
          />
        </div>
      </div>
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending || types.length === 0 || left <= 0}>
          {pending ? "Génération en cours… (jusqu'à une minute)" : "Générer les questions"}
        </button>
        <span className="text-xs text-slate-500">{left} génération{left > 1 ? "s" : ""} restante{left > 1 ? "s" : ""} sur 24 h</span>
      </div>
    </form>
  );
}

function ProposalPreview({ q }: { q: QuestionInput }) {
  const expected = describeExpected(q);
  return (
    <div className="min-w-0 space-y-1 text-sm">
      <p className="text-xs font-semibold uppercase text-brand-600">{TYPE_LABELS[q.type]}</p>
      <p className="text-base font-medium">{summarizePrompt(q.type, q.prompt)}</p>
      {q.type === "MCQ" && (
        <ul className="space-y-0.5">
          {q.data.choices.map((c, i) => (
            <li key={i} className={c.correct ? "font-medium text-green-700" : "text-slate-600"}>
              {c.correct ? "✓" : "·"} {c.text}
            </li>
          ))}
        </ul>
      )}
      {q.type === "FLASHCARD" && <p className="text-slate-700">Verso : {q.data.back}</p>}
      {q.type !== "MCQ" && q.type !== "FLASHCARD" && expected && (
        <p className="text-slate-700">
          Réponse : <strong>{expected}</strong>
        </p>
      )}
      {q.explanation && <p className="text-slate-500">{q.explanation}</p>}
    </div>
  );
}
