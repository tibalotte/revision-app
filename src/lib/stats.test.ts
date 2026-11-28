import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDeckStats, hardestQuestions, percent } from "./stats";

const now = new Date("2026-05-10T12:00:00Z");
const d = (days: number) => new Date(now.getTime() - days * 864e5);

const base = {
  students: [
    { id: "s1", name: "Zoé" },
    { id: "s2", name: "Ali" },
    { id: "s3", name: "Émile" },
  ],
  questions: [
    { id: "q1", position: 0 },
    { id: "q2", position: 1 },
  ],
  threshold: 2,
  now,
};

test("computeDeckStats aggregates per student, per question and overall", () => {
  const st = computeDeckStats({
    ...base,
    attempts: [
      { studentId: "s1", questionId: "q1", correct: true, count: 2, last: d(1) },
      { studentId: "s1", questionId: "q2", correct: false, count: 2, last: d(2) },
      { studentId: "s1", questionId: "q2", correct: true, count: 1, last: d(1) },
      { studentId: "s2", questionId: "q1", correct: false, count: 1, last: d(20) },
      // Ignored: student not in this classroom / question not in this deck.
      { studentId: "zz", questionId: "q1", correct: true, count: 9, last: d(0) },
      { studentId: "s1", questionId: "qX", correct: true, count: 9, last: d(0) },
    ],
    cards: [
      { studentId: "s1", questionId: "q1", streak: 2 },
      { studentId: "s1", questionId: "q2", streak: 1 },
      { studentId: "s2", questionId: "q1", streak: 0 },
    ],
  });
  assert.deepEqual(st.students.map((s) => s.name), ["Ali", "Émile", "Zoé"]);
  const zoe = st.students.find((s) => s.id === "s1")!;
  assert.equal(zoe.attempts, 5);
  assert.equal(zoe.successRate, 3 / 5);
  assert.equal(zoe.completion, 1);
  assert.equal(zoe.anchored, 1);
  const emile = st.students.find((s) => s.id === "s3")!;
  assert.equal(emile.successRate, null);
  assert.equal(emile.lastActivity, null);
  const q2 = st.questions[1];
  assert.equal(q2.successRate, 1 / 3);
  assert.equal(q2.seenBy, 1);
  assert.equal(st.summary.activeLast7Days, 1);
  assert.equal(st.summary.avgCompletion, (1 + 0.5 + 0) / 3);
  assert.equal(st.summary.avgAnchored, 1 / 6);
  assert.equal(st.summary.successRate, 3 / 6);
});

test("hardestQuestions ranks by lowest success with enough attempts", () => {
  const qs = [
    { id: "a", position: 0, attempts: 10, correct: 9, successRate: 0.9, seenBy: 3, anchoredBy: 2 },
    { id: "b", position: 1, attempts: 10, correct: 3, successRate: 0.3, seenBy: 3, anchoredBy: 0 },
    { id: "c", position: 2, attempts: 2, correct: 0, successRate: 0, seenBy: 1, anchoredBy: 0 },
    { id: "d", position: 3, attempts: 5, correct: 5, successRate: 1, seenBy: 2, anchoredBy: 2 },
  ];
  assert.deepEqual(hardestQuestions(qs).map((q) => q.id), ["b", "a"]);
});

test("percent formats rates", () => {
  assert.equal(percent(null), "—");
  assert.equal(percent(0.666), "67 %");
});
