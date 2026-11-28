"use client";

import { useActionState } from "react";
import { changePassword, deleteAccount, updateProfile } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

function Success({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>;
}

export function AccountForms({ name, email, isTeacher }: { name: string; email: string; isTeacher: boolean }) {
  const [profile, profileAction] = useActionState(updateProfile, undefined);
  const [password, passwordAction] = useActionState(changePassword, undefined);
  const [removal, removalAction] = useActionState(deleteAccount, undefined);

  return (
    <>
      <form action={profileAction} className="card space-y-3">
        <h2 className="font-semibold">Mes informations</h2>
        <div>
          <label htmlFor="name" className="label">Nom</label>
          <input id="name" name="name" className="input" defaultValue={name} required />
        </div>
        <div>
          <label htmlFor="email" className="label">E-mail</label>
          <input id="email" name="email" type="email" className="input" defaultValue={email} required />
        </div>
        <FormError message={profile?.error} />
        <Success message={profile?.values?.ok} />
        <SubmitButton pendingText="Enregistrement…">Enregistrer</SubmitButton>
      </form>

      <form action={passwordAction} className="card space-y-3">
        <h2 className="font-semibold">Mot de passe</h2>
        <div>
          <label htmlFor="current" className="label">Mot de passe actuel</label>
          <input id="current" name="current" type="password" className="input" required autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="next" className="label">Nouveau mot de passe</label>
          <input id="next" name="next" type="password" className="input" required minLength={8} autoComplete="new-password" />
        </div>
        <FormError message={password?.error} />
        <Success message={password?.values?.ok} />
        <SubmitButton pendingText="Modification…">Changer le mot de passe</SubmitButton>
      </form>

      <form
        action={removalAction}
        className="card space-y-3 border-red-200"
        onSubmit={(e) => {
          if (!confirm("Supprimer définitivement votre compte et toutes vos données ? Cette action est irréversible.")) {
            e.preventDefault();
          }
        }}
      >
        <h2 className="font-semibold text-red-700">Supprimer mon compte</h2>
        <p className="text-sm text-slate-600">
          Retire votre consentement et efface définitivement votre compte
          {isTeacher ? ", vos classes et les inscriptions de vos élèves" : " et vos inscriptions"}.
        </p>
        <div>
          <label htmlFor="delete-password" className="label">Confirmez avec votre mot de passe</label>
          <input id="delete-password" name="password" type="password" className="input" required autoComplete="current-password" />
        </div>
        <FormError message={removal?.error} />
        <SubmitButton className="btn-danger" pendingText="Suppression…">Supprimer définitivement</SubmitButton>
      </form>
    </>
  );
}
