import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AccountForms } from "./account-forms";

export const metadata = { title: "Mon compte · Ancrage" };

export default async function AccountPage() {
  const current = await requireUser();
  const user = await db.user.findUniqueOrThrow({
    where: { id: current.id },
    select: { name: true, email: true, role: true, privacyConsentAt: true, privacyPolicyVersion: true },
  });

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Mon compte</h1>
      <AccountForms name={user.name} email={user.email} isTeacher={user.role === "TEACHER"} />
      <section className="card space-y-2">
        <h2 className="font-semibold">Mes données</h2>
        <p className="text-sm text-slate-600">
          Politique de confidentialité acceptée le {user.privacyConsentAt.toLocaleDateString("fr-CA")} (version{" "}
          {user.privacyPolicyVersion}).
        </p>
        <a href="/compte/export" className="btn-secondary">Télécharger mes données (JSON)</a>
      </section>
    </div>
  );
}
