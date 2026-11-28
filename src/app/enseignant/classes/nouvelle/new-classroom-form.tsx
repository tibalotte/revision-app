"use client";

import { useActionState } from "react";
import { createClassroom } from "@/app/actions/classrooms";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

export function NewClassroomForm() {
  const [state, action] = useActionState(createClassroom, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label htmlFor="name" className="label">Nom de la classe</label>
        <input id="name" name="name" className="input" required placeholder="ex. Biologie — 2e année" />
      </div>
      <div>
        <label htmlFor="description" className="label">Description (facultatif)</label>
        <textarea id="description" name="description" className="input" rows={3} />
      </div>
      <FormError message={state?.error} />
      <SubmitButton pendingText="Création…">Créer la classe</SubmitButton>
    </form>
  );
}
