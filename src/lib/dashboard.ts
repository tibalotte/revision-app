import "server-only";
import { db } from "@/lib/db";
import { computeDeckStats } from "@/lib/stats";

/** Loads a teacher's deck with per-classroom statistics. Returns null if the deck is not theirs. */
export async function loadDeckDashboard(teacherId: string, deckId: string, classroomId: string | undefined) {
  const deck = await db.deck.findFirst({
    where: { id: deckId, teacherId },
    include: {
      questions: { orderBy: { position: "asc" } },
      assignments: { include: { classroom: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!deck) return null;
  const classrooms = deck.assignments.map((a) => a.classroom);
  const selected = classrooms.find((c) => c.id === classroomId) ?? classrooms[0];
  if (!selected) return { deck, classrooms, selected: null, stats: null };

  const enrollments = await db.enrollment.findMany({
    where: { classroomId: selected.id },
    include: { student: { select: { id: true, name: true } } },
  });
  const studentIds = enrollments.map((e) => e.student.id);
  const questionIds = deck.questions.map((q) => q.id);
  const [groups, cards] = await Promise.all([
    db.reviewLog.groupBy({
      by: ["studentId", "questionId", "correct"],
      where: { studentId: { in: studentIds }, questionId: { in: questionIds } },
      _count: { _all: true },
      _max: { reviewedAt: true },
    }),
    db.reviewCard.findMany({
      where: { studentId: { in: studentIds }, questionId: { in: questionIds } },
      select: { studentId: true, questionId: true, streak: true },
    }),
  ]);
  const stats = computeDeckStats({
    students: enrollments.map((e) => e.student),
    questions: deck.questions,
    attempts: groups.map((g) => ({
      studentId: g.studentId,
      questionId: g.questionId,
      correct: g.correct,
      count: g._count._all,
      last: g._max.reviewedAt!,
    })),
    cards,
    threshold: deck.anchorThreshold,
    now: new Date(),
  });
  return { deck, classrooms, selected, stats };
}
