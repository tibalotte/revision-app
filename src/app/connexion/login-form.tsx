"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" defaultValue={state?.values?.email} key={state?.values?.email} />
      </div>
      <div>
        <label htmlFor="password" className="label">Mot de passe</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
      </div>
      <FormError message={state?.error} />
      <SubmitButton pendingText="Connexion…">Se connecter</SubmitButton>
    </form>
  );
}
