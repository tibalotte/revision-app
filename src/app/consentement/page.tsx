import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { acceptPolicy } from "@/app/actions/account";
import { POLICY_VERSION } from "@/lib/privacy";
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
        <p>
          Nous avons ajouté la <strong>révision adaptative</strong> : pour planifier vos révisions, Ancrage enregistre
          désormais si chacune de vos réponses est juste ou fausse, et quand. Le texte de vos réponses n&apos;est pas
          conservé.
        </p>
        <p>
          Lisez la{" "}
          <Link href="/confidentialite" target="_blank" className="text-brand-600 underline">
            politique de confidentialité
          </Link>{" "}
          (version {POLICY_VERSION}) avant de continuer.
        </p>
        <form action={acceptPolicy}>
          <SubmitButton pendingText="Enregistrement…">J&apos;accepte et je continue</SubmitButton>
        </form>
      </div>
      <details className="card">
        <summary className="cursor-pointer font-medium">Je refuse : supprimer mon compte</summary>
        <div className="mt-3">
          <DeleteAccountForm />
        </div>
      </details>
    </div>
  );
}
