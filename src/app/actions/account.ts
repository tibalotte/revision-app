"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { destroySession, getCurrentUser, hashPassword, homeFor, requireUser, verifyPassword } from "@/lib/auth";
import { POLICY_VERSION } from "@/lib/privacy";
import type { FormState } from "./auth";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  email: z.email("Adresse e-mail invalide.").trim().toLowerCase(),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await db.user.update({ where: { id: user.id }, data: parsed.data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Cette adresse e-mail est déjà utilisée." };
    }
    throw e;
  }
  revalidatePath("/", "layout");
  return { values: { ok: "Profil mis à jour." } };
}

const passwordSchema = z.object({
  current: z.string(),
  next: z.string().min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères.").max(200),
});

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(parsed.data.current, row.passwordHash))) {
    return { error: "Mot de passe actuel incorrect." };
  }
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(parsed.data.next) } });
  return { values: { ok: "Mot de passe modifié." } };
}

export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  // Not requireUser(): someone who refuses an updated policy must still be able to delete their account.
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(String(formData.get("password") ?? ""), row.passwordHash))) {
    return { error: "Mot de passe incorrect." };
  }
  await destroySession();
  // Les sessions, classes créées et inscriptions sont supprimées en cascade.
  await db.user.delete({ where: { id: user.id } });
  redirect("/?compte=supprime");
}

/** Records consent to the current privacy policy version. */
export async function acceptPolicy() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  await db.user.update({
    where: { id: user.id },
    data: { privacyConsentAt: new Date(), privacyPolicyVersion: POLICY_VERSION },
  });
  redirect(homeFor(user.role));
}
