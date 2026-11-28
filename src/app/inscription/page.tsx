import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Créer un compte · Ancrage" };

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Créer un compte</h1>
      <SignupForm />
      <p className="text-sm text-slate-600">
        Déjà inscrit ? <Link href="/connexion" className="text-brand-600 underline">Se connecter</Link>
      </p>
    </div>
  );
}
