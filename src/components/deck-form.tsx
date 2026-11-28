"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";
import { toDateInput } from "@/lib/format";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function DeckForm({
  action,
  initial,
  submitLabel,
}: {
  action: Action;
  initial?: { title: string; description: string | null; anchorThreshold: number; dueDate: Date | null };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <label htmlFor="title" className="label">Titre du parcours</label>
        <input id="title" name="title" className="input" required defaultValue={initial?.title} placeholder="ex. La cellule — chapitre 2" />
      </div>
      <div>
        <label htmlFor="description" className="label">Description (facultatif)</label>
        <textarea id="description" name="description" className="input" rows={2} defaultValue={initial?.description ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="anchorThreshold" className="label">Seuil d&apos;ancrage</label>
          <input
            id="anchorThreshold"
            name="anchorThreshold"
            type="number"
            min={1}
            max={10}
            className="input"
            defaultValue={initial?.anchorThreshold ?? 3}
            required
          />
          <p className="mt-1 text-xs text-slate-500">Bonnes réponses d&apos;affilée pour qu&apos;une question soit acquise.</p>
        </div>
        <div>
          <label htmlFor="dueDate" className="label">Échéance (facultatif)</label>
          <input id="dueDate" name="dueDate" type="date" className="input" defaultValue={toDateInput(initial?.dueDate ?? null)} />
          <p className="mt-1 text-xs text-slate-500">Ex. date d&apos;examen : les révisions seront planifiées avant.</p>
        </div>
      </div>
      <FormError message={state?.error} />
      {state?.values?.ok && <p className="text-sm text-green-700">{state.values.ok}</p>}
      <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
    </form>
  );
}
