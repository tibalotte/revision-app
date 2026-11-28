import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** Loi 25 : droit d'accès et de portabilité — export dans un format structuré et couramment utilisé (JSON). */
export async function GET() {
  const current = await getCurrentUser();
  if (!current) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const user = await db.user.findUniqueOrThrow({
    where: { id: current.id },
    select: {
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      privacyConsentAt: true,
      privacyPolicyVersion: true,
      ageConfirmedAt: true,
      classrooms: { select: { name: true, description: true, inviteCode: true, createdAt: true } },
      enrollments: { select: { joinedAt: true, classroom: { select: { name: true } } } },
      decks: { select: { title: true, description: true, createdAt: true, _count: { select: { questions: true } } } },
      reviewCards: {
        select: {
          due: true,
          streak: true,
          reps: true,
          lapses: true,
          stability: true,
          difficulty: true,
          lastReview: true,
          question: { select: { prompt: true, deck: { select: { title: true } } } },
        },
      },
      reviewLogs: {
        orderBy: { reviewedAt: "asc" },
        select: { reviewedAt: true, correct: true, question: { select: { prompt: true } } },
      },
    },
  });

  const body = JSON.stringify({ exportedAt: new Date().toISOString(), user }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mes-donnees-ancrage.json"',
      "Cache-Control": "no-store",
    },
  });
}
