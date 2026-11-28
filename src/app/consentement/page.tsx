import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { acceptPolicy } from "@/app/actions/account";
import { POLICY_CHANGES, POLICY_VERSION } from "@/lib/privacy";
import { SubmitButton } from "@/components/submit-button";
import { DeleteAccountForm } from "./delete-account-form";

export const metadata = { title: "Mise à jour de la politique · Ancrage" };

export default async function ConsentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  if (user.privacyPolicyVersion === POLICY_VERSION) redirect(homeFor(user.role));

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Notre politique de confidentialité a changé</h1>
      <div className="card space-y-3">
        <p className="font-medium">Principaux changements :</p>
        <ul className="ml-5 list-disc space-y-1 text-sm">
          {POLICY_CHANGES.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p>
          Lisez la{" "}
          <Link href="/confidentialite" target="_blank" className="text-brand-600 underline">
            politique de confidentialité
          </Link>{" "}
          (version {POLICY_VERSION}) avant de continuer.
        </p>
        <form action={acceptPolicy}>
          <SubmitButton pendingText="Enregistrement…">J&apos;en ai pris connaissance, continuer</SubmitButton>
        </form>
      </div>
      <details className="card">
        <summary className="cursor-pointer font-medium">Je ne souhaite plus utiliser la plateforme : supprimer mon compte</summary>
        <div className="mt-3">
          <DeleteAccountForm />
        </div>
      </details>
    </div>
  );
}
