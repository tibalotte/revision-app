import { requireUser } from "@/lib/auth";
import { createDeck } from "@/app/actions/decks";
import { DeckForm } from "@/components/deck-form";

export const metadata = { title: "Nouveau parcours · Ancrage" };

export default async function NewDeckPage() {
  await requireUser("TEACHER");
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Nouveau parcours</h1>
      <DeckForm action={createDeck} submitLabel="Créer le parcours" />
    </div>
  );
}
