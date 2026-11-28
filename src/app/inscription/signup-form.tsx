"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signup } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  const [role, setRole] = useState(state?.values?.role || "STUDENT");
  return (
    <form action={action} className="card space-y-4" key={JSON.stringify(state?.values ?? {})}>
      <fieldset>
        <legend className="label">Je suis</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "STUDENT", label: "Élève / étudiant" },
            { value: "TEACHER", label: "Enseignant" },
          ].map((r) => (
            <label
              key={r.value}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
            >
              <input type="radio" name="role" value={r.value} required checked={role === r.value} onChange={() => setRole(r.value)} />
              <span className="text-sm">{r.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="name" className="label">Nom complet</label>
        <input id="name" name="name" className="input" required autoComplete="name" defaultValue={state?.values?.name} />
      </div>
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" defaultValue={state?.values?.email} />
      </div>
      <div>
        <label htmlFor="password" className="label">Mot de passe (8 caractères minimum)</label>
        <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      {role === "STUDENT" && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="ageConfirmed" className="mt-1" />
          <span>
            J&apos;ai 14 ans ou plus. <span className="text-slate-500">(En dessous de 14 ans, le consentement
            d&apos;un parent ou tuteur est obligatoire : demandez à votre enseignant.)</span>
          </span>
        </label>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="privacyConsent" className="mt-1" required />
        <span>
          J&apos;ai lu la{" "}
          <Link href="/confidentialite" target="_blank" className="text-brand-600 underline">
            politique de confidentialité
          </Link>{" "}
          et j&apos;accepte que mes renseignements personnels soient utilisés aux fins qui y sont décrites.
        </span>
      </label>
      <FormError message={state?.error} />
      <SubmitButton pendingText="Création…">Créer mon compte</SubmitButton>
    </form>
  );
}
