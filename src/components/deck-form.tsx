"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function DeckForm({
  action,
  initial,
  submitLabel,
}: {
  action: Action;
  initial?: { title: string; description: string | null };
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
      <FormError message={state?.error} />
      {state?.values?.ok && <p className="text-sm text-green-700">{state.values.ok}</p>}
      <SubmitButton pendingText="Enregistrement…">{submitLabel}</SubmitButton>
    </form>
  );
}
