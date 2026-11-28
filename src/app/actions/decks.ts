"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { validateQuestion } from "@/lib/questions";
import { parseDateInput } from "@/lib/format";
import type { FormState } from "./auth";

const deckSchema = z.object({
  title: z.string().trim().min(2, "Le titre doit contenir au moins 2 caractères.").max(150),
  description: z.string().trim().max(1000).optional(),
  anchorThreshold: z.coerce
    .number({ message: "Seuil d'ancrage invalide." })
    .int()
    .min(1, "Le seuil d'ancrage doit être entre 1 et 10.")
    .max(10, "Le seuil d'ancrage doit être entre 1 et 10."),
  dueDate: z.string().optional(),
});

function deckFields(data: z.infer<typeof deckSchema>) {
  return {
    title: data.title,
    description: data.description || null,
    anchorThreshold: data.anchorThreshold,
    dueDate: data.dueDate ? parseDateInput(data.dueDate) : null,
  };
}

async function ownedDeck(deckId: string) {
  const teacher = await requireUser("TEACHER");
  const deck = await db.deck.findFirst({ where: { id: deckId, teacherId: teacher.id } });
  if (!deck) throw new Error("Parcours introuvable.");
  return deck;
}

const deckPath = (id: string) => `/enseignant/parcours/${id}`;

export async function createDeck(_prev: FormState, formData: FormData): Promise<FormState> {
  const teacher = await requireUser("TEACHER");
  const parsed = deckSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const deck = await db.deck.create({ data: { ...deckFields(parsed.data), teacherId: teacher.id } });
  redirect(deckPath(deck.id));
}

export async function updateDeck(deckId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const deck = await ownedDeck(deckId);
  const parsed = deckSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.deck.update({ where: { id: deck.id }, data: deckFields(parsed.data) });
  revalidatePath(deckPath(deck.id));
  return { values: { ok: "Parcours enregistré." } };
}

export async function deleteDeck(deckId: string) {
  const deck = await ownedDeck(deckId);
  await db.deck.delete({ where: { id: deck.id } });
  redirect("/enseignant/parcours");
}

/** Creates (questionId = null) or updates a question. `payload` is the editor's JSON. */
export async function saveQuestion(
  deckId: string,
  questionId: string | null,
  payload: string,
): Promise<{ error?: string }> {
  const deck = await ownedDeck(deckId);
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return { error: "Données invalides." };
  }
  const result = validateQuestion(raw);
  if (!result.ok) return { error: result.error };
  const q = result.value;
  const fields = {
    type: q.type,
    prompt: q.prompt,
    explanation: q.explanation ?? null,
    data: q.data as Prisma.InputJsonValue,
  };

  if (questionId) {
    const { count } = await db.question.updateMany({ where: { id: questionId, deckId: deck.id }, data: fields });
    if (count === 0) return { error: "Question introuvable." };
  } else {
    const last = await db.question.aggregate({ where: { deckId: deck.id }, _max: { position: true } });
    await db.question.create({ data: { ...fields, deckId: deck.id, position: (last._max.position ?? -1) + 1 } });
  }
  await db.deck.update({ where: { id: deck.id }, data: { updatedAt: new Date() } });
  redirect(deckPath(deck.id));
}

export async function deleteQuestion(deckId: string, questionId: string) {
  const deck = await ownedDeck(deckId);
  await db.question.deleteMany({ where: { id: questionId, deckId: deck.id } });
  revalidatePath(deckPath(deck.id));
}

export async function moveQuestion(deckId: string, questionId: string, direction: "up" | "down") {
  const deck = await ownedDeck(deckId);
  const questions = await db.question.findMany({
    where: { deckId: deck.id },
    orderBy: { position: "asc" },
    select: { id: true },
  });
  const i = questions.findIndex((q) => q.id === questionId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= questions.length) return;
  [questions[i], questions[j]] = [questions[j], questions[i]];
  // Rewrite positions densely so ordering stays consistent even after deletions.
  await db.$transaction(
    questions.map((q, position) => db.question.update({ where: { id: q.id }, data: { position } })),
  );
  revalidatePath(deckPath(deck.id));
}

export async function setDeckAssignments(deckId: string, formData: FormData) {
  const deck = await ownedDeck(deckId);
  const wanted = formData.getAll("classroomId").map(String);
  // Only the teacher's own classrooms can be targeted.
  const owned = await db.classroom.findMany({
    where: { id: { in: wanted }, teacherId: deck.teacherId },
    select: { id: true },
  });
  const ids = owned.map((c) => c.id);
  await db.$transaction([
    db.deckAssignment.deleteMany({ where: { deckId: deck.id, classroomId: { notIn: ids } } }),
    db.deckAssignment.createMany({
      data: ids.map((classroomId) => ({ deckId: deck.id, classroomId })),
      skipDuplicates: true,
    }),
  ]);
  revalidatePath(deckPath(deck.id));
}
