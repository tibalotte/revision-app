/**
 * Teacher dashboard aggregates. Pure module (no DB) so it can be unit-tested.
 * Input rows are pre-aggregated by the database (counts per student × question × correct).
 */

export type AttemptGroup = { studentId: string; questionId: string; correct: boolean; count: number; last: Date };
export type CardRow = { studentId: string; questionId: string; streak: number };

export type StudentStats = {
  id: string;
  name: string;
  seen: number;
  anchored: number;
  attempts: number;
  correct: number;
  /** null when the student has not answered anything yet. */
  successRate: number | null;
  completion: number;
  lastActivity: Date | null;
};

export type QuestionStats = {
  id: string;
  position: number;
  attempts: number;
  correct: number;
  successRate: number | null;
  seenBy: number;
  anchoredBy: number;
};

export type DeckStats = {
  students: StudentStats[];
  questions: QuestionStats[];
  summary: {
    studentCount: number;
    activeLast7Days: number;
    avgCompletion: number;
    avgAnchored: number;
    successRate: number | null;
  };
};

const rate = (num: number, den: number) => (den === 0 ? null : num / den);

export function computeDeckStats(input: {
  students: { id: string; name: string }[];
  questions: { id: string; position: number }[];
  attempts: AttemptGroup[];
  cards: CardRow[];
  threshold: number;
  now: Date;
}): DeckStats {
  const { students, questions, attempts, cards, threshold, now } = input;
  const studentIds = new Set(students.map((s) => s.id));
  const questionIds = new Set(questions.map((q) => q.id));
  const keep = <T extends { studentId: string; questionId: string }>(r: T) =>
    studentIds.has(r.studentId) && questionIds.has(r.questionId);

  const sMap = new Map<string, StudentStats>(
    students.map((s) => [
      s.id,
      { id: s.id, name: s.name, seen: 0, anchored: 0, attempts: 0, correct: 0, successRate: null, completion: 0, lastActivity: null },
    ]),
  );
  const qMap = new Map<string, QuestionStats>(
    questions.map((q) => [q.id, { id: q.id, position: q.position, attempts: 0, correct: 0, successRate: null, seenBy: 0, anchoredBy: 0 }]),
  );

  for (const a of attempts.filter(keep)) {
    const s = sMap.get(a.studentId)!;
    const q = qMap.get(a.questionId)!;
    s.attempts += a.count;
    q.attempts += a.count;
    if (a.correct) {
      s.correct += a.count;
      q.correct += a.count;
    }
    if (!s.lastActivity || a.last > s.lastActivity) s.lastActivity = a.last;
  }
  for (const c of cards.filter(keep)) {
    const s = sMap.get(c.studentId)!;
    const q = qMap.get(c.questionId)!;
    s.seen++;
    q.seenBy++;
    if (c.streak >= threshold) {
      s.anchored++;
      q.anchoredBy++;
    }
  }

  const total = questions.length;
  const studentStats = [...sMap.values()].map((s) => ({
    ...s,
    successRate: rate(s.correct, s.attempts),
    completion: total ? s.seen / total : 0,
  }));
  const questionStats = [...qMap.values()].map((q) => ({ ...q, successRate: rate(q.correct, q.attempts) }));

  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const n = studentStats.length;
  const sum = (f: (s: StudentStats) => number) => studentStats.reduce((acc, s) => acc + f(s), 0);
  const allAttempts = sum((s) => s.attempts);

  return {
    students: studentStats.sort((a, b) => a.name.localeCompare(b.name, "fr")),
    questions: questionStats.sort((a, b) => a.position - b.position),
    summary: {
      studentCount: n,
      activeLast7Days: studentStats.filter((s) => s.lastActivity && s.lastActivity.getTime() >= weekAgo).length,
      avgCompletion: n ? sum((s) => s.completion) / n : 0,
      avgAnchored: n && total ? sum((s) => s.anchored) / (n * total) : 0,
      successRate: rate(sum((s) => s.correct), allAttempts),
    },
  };
}

/** Questions most worth re-teaching: lowest success rate among those answered at least `minAttempts` times. */
export function hardestQuestions(qs: QuestionStats[], limit = 3, minAttempts = 3) {
  return qs
    .filter((q) => q.attempts >= minAttempts && q.successRate !== null && q.successRate < 1)
    .sort((a, b) => a.successRate! - b.successRate! || b.attempts - a.attempts)
    .slice(0, limit);
}

export function percent(r: number | null) {
  return r === null ? "—" : `${Math.round(r * 100)} %`;
}
