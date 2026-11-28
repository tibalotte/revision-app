"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite";
import { purgeInaccessibleReviews } from "@/lib/review-service";
import type { FormState } from "./auth";

/** Retries on the rare unique-constraint clash of a freshly generated invite code. */
async function withUniqueCode<T>(fn: (code: string) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(generateInviteCode());
    } catch (e) {
      const clash = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!clash || attempt >= 4) throw e;
    }
  }
}

const classroomSchema = z.object({
  name: z.string().trim().min(2, "Le nom de la classe doit contenir au moins 2 caractères.").max(100),
  description: z.string().trim().max(500).optional(),
});

export async function createClassroom(_prev: FormState, formData: FormData): Promise<FormState> {
  const teacher = await requireUser("TEACHER");
  const parsed = classroomSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const classroom = await withUniqueCode((inviteCode) =>
    db.classroom.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        inviteCode,
        teacherId: teacher.id,
      },
    }),
  );
  redirect(`/enseignant/classes/${classroom.id}`);
}

async function ownedClassroom(classroomId: string) {
  const teacher = await requireUser("TEACHER");
  const classroom = await db.classroom.findFirst({ where: { id: classroomId, teacherId: teacher.id } });
  if (!classroom) throw new Error("Classe introuvable.");
  return classroom;
}

export async function regenerateInviteCode(classroomId: string) {
  const classroom = await ownedClassroom(classroomId);
  await withUniqueCode((inviteCode) =>
    db.classroom.update({ where: { id: classroom.id }, data: { inviteCode } }),
  );
  revalidatePath(`/enseignant/classes/${classroom.id}`);
}

export async function removeStudent(classroomId: string, studentId: string) {
  const classroom = await ownedClassroom(classroomId);
  await db.enrollment.deleteMany({ where: { classroomId: classroom.id, studentId } });
  await purgeInaccessibleReviews([studentId]);
  revalidatePath(`/enseignant/classes/${classroom.id}`);
}

export async function deleteClassroom(classroomId: string) {
  const classroom = await ownedClassroom(classroomId);
  const students = await db.enrollment.findMany({ where: { classroomId: classroom.id }, select: { studentId: true } });
  await db.classroom.delete({ where: { id: classroom.id } });
  await purgeInaccessibleReviews(students.map((s) => s.studentId));
  redirect("/enseignant");
}

export async function joinClassroom(_prev: FormState, formData: FormData): Promise<FormState> {
  const student = await requireUser("STUDENT");
  const code = normalizeInviteCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "Saisissez le code donné par votre enseignant." };

  const classroom = await db.classroom.findUnique({ where: { inviteCode: code } });
  if (!classroom) return { error: "Aucune classe ne correspond à ce code." };

  await db.enrollment.upsert({
    where: { studentId_classroomId: { studentId: student.id, classroomId: classroom.id } },
    create: { studentId: student.id, classroomId: classroom.id },
    update: {},
  });
  revalidatePath("/eleve");
  return undefined;
}

export async function leaveClassroom(classroomId: string) {
  const student = await requireUser("STUDENT");
  await db.enrollment.deleteMany({ where: { classroomId, studentId: student.id } });
  await purgeInaccessibleReviews([student.id]);
  revalidatePath("/eleve");
}
