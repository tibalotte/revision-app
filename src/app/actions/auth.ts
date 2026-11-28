"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, homeFor, verifyPassword } from "@/lib/auth";
import { MIN_SELF_SIGNUP_AGE, POLICY_VERSION } from "@/lib/privacy";

/** `values` echoes non-secret fields back so the form can refill them after an error. */
export type FormState = { error?: string; values?: Record<string, string> } | undefined;

function echo(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  email: z.email("Adresse e-mail invalide.").trim().toLowerCase(),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(200),
  role: z.enum(["TEACHER", "STUDENT"], { message: "Choisissez un rôle." }),
  privacyConsent: z.literal("on", { message: "Vous devez accepter la politique de confidentialité pour créer un compte." }),
  ageConfirmed: z.literal("on").optional(),
});

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  const values = echo(formData, ["name", "email", "role"]);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const { name, email, password, role, ageConfirmed } = parsed.data;
  if (role === "STUDENT" && !ageConfirmed) {
    return {
      error: `Les élèves de moins de ${MIN_SELF_SIGNUP_AGE} ans ne peuvent pas créer leur compte eux-mêmes : le consentement d'un parent ou tuteur est requis.`,
      values,
    };
  }
  const now = new Date();

  let userId: string;
  try {
    const user = await db.user.create({
      data: {
        name,
        email,
        role,
        passwordHash: await hashPassword(password),
        privacyConsentAt: now,
        privacyPolicyVersion: POLICY_VERSION,
        ageConfirmedAt: role === "STUDENT" ? now : null,
      },
    });
    userId = user.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Un compte existe déjà avec cette adresse e-mail.", values };
    }
    throw e;
  }

  await createSession(userId);
  redirect(homeFor(role));
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const values = echo(formData, ["email"]);
  if (!parsed.success) return { error: "Identifiants invalides.", values };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "E-mail ou mot de passe incorrect.", values };
  }

  await createSession(user.id);
  redirect(homeFor(user.role));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
