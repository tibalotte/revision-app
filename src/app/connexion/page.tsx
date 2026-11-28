import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Connexion · Ancrage" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Connexion</h1>
      <LoginForm />
      <p className="text-sm text-slate-600">
        Pas encore de compte ? <Link href="/inscription" className="text-brand-600 underline">Créer un compte</Link>
      </p>
    </div>
  );
}
