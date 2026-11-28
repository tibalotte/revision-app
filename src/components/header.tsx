import Link from "next/link";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href={user ? homeFor(user.role) : "/"} className="text-lg font-bold text-brand-600">
            Ancrage
          </Link>
          {user?.role === "TEACHER" && (
            <nav className="flex gap-3 text-sm font-medium text-slate-700">
              <Link href="/enseignant" className="hover:text-brand-600">Classes</Link>
              <Link href="/enseignant/parcours" className="hover:text-brand-600">Parcours</Link>
            </nav>
          )}
        </div>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-600 md:inline">
              {user.name} · {user.role === "TEACHER" ? "Enseignant" : "Élève"}
            </span>
            <Link href="/compte" className="btn-secondary">Mon compte</Link>
            <form action={logout}>
              <button className="btn-secondary">Déconnexion</button>
            </form>
          </div>
        ) : (
          <nav className="flex gap-2 text-sm">
            <Link href="/connexion" className="btn-secondary">Connexion</Link>
            <Link href="/inscription" className="btn-primary">Créer un compte</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
