"use client";

import { useActionState } from "react";
import { deleteAccount } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-slate-600">Votre compte et toutes vos données seront effacés définitivement.</p>
      <label htmlFor="refuse-password" className="label">Confirmez avec votre mot de passe</label>
      <input id="refuse-password" name="password" type="password" className="input" required autoComplete="current-password" />
      <FormError message={state?.error} />
      <SubmitButton className="btn-danger" pendingText="Suppression…">Supprimer définitivement</SubmitButton>
    </form>
  );
}
