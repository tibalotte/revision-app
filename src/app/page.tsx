import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";

const features = [
  {
    title: "Révisions qui s'adaptent",
    text: "Les questions ratées reviennent plus souvent, les notions acquises s'espacent : chacun révise ce dont il a besoin.",
  },
  {
    title: "Parcours créés par l'enseignant",
    text: "QCM, flashcards, textes à trous, associations : l'enseignant prépare le contenu, l'élève s'entraîne à son rythme.",
  },
  {
    title: "Suivi de la progression",
    text: "Taux de réussite et de maîtrise par élève et par question, pour repérer ce qui bloque avant l'examen.",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ compte?: string }> }) {
  const { compte } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <div className="space-y-10">
      {compte === "supprime" && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Votre compte et vos données ont été supprimés définitivement.
        </p>
      )}
      <section className="space-y-4 pt-6 text-center">
        <h1 className="text-3xl font-bold sm:text-4xl">Retenir durablement, pas seulement pour l&apos;examen</h1>
        <p className="mx-auto max-w-2xl text-slate-600">
          Ancrage aide les enseignants à créer des parcours de révision et les élèves à les travailler au bon
          moment grâce à la répétition espacée.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/inscription" className="btn-primary">Créer un compte</Link>
          <Link href="/connexion" className="btn-secondary">J&apos;ai déjà un compte</Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="card">
            <h2 className="mb-2 font-semibold">{f.title}</h2>
            <p className="text-sm text-slate-600">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
