import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AI_DAILY_LIMIT, aiConfigured } from "@/lib/ai";
import { AiGenerator } from "@/components/questions/ai-generator";

export const metadata = { title: "Générer des questions · Ancrage" };

export default async function GeneratePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({ where: { id, teacherId: teacher.id }, select: { id: true, title: true } });
  if (!deck) notFound();
  const used = await db.aiGeneration.count({
    where: { teacherId: teacher.id, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/enseignant/parcours/${deck.id}`} className="text-sm text-brand-600 hover:underline">← {deck.title}</Link>
      <h1 className="text-2xl font-bold">Générer des questions avec l&apos;IA</h1>
      {aiConfigured() ? (
        <AiGenerator deckId={deck.id} remaining={Math.max(0, AI_DAILY_LIMIT - used)} />
      ) : (
        <p className="card text-slate-600">
          La génération par IA n&apos;est pas activée sur ce serveur. L&apos;administrateur doit définir la variable
          d&apos;environnement <code>ANTHROPIC_API_KEY</code>.
        </p>
      )}
    </div>
  );
}
