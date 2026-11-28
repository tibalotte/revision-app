import { test } from "node:test";
import assert from "node:assert/strict";
import { clampToDeadline, isAnchored, isDue, pickNext, review } from "./srs";
import { activeStreak, dailyActivity, dayKey, forecast } from "./planning";

const T0 = new Date("2026-01-10T12:00:00Z");
const day = 24 * 60 * 60 * 1000;

test("review: a new card answered correctly gets a later due date and streak 1", () => {
  const r = review(null, true, T0, null);
  assert.ok(r.columns.due > T0);
  assert.equal(r.streak, 1);
  assert.equal(r.columns.reps, 1);
});

test("review: a wrong answer resets the streak and comes back soon", () => {
  let r = review(null, true, T0, null);
  r = review({ ...r.columns, streak: r.streak }, true, r.columns.due, null);
  const wrong = review({ ...r.columns, streak: r.streak }, false, r.columns.due, null);
  assert.equal(wrong.streak, 0);
  assert.ok(wrong.columns.due.getTime() - r.columns.due.getTime() < 60 * 60 * 1000);
});

test("review: intervals grow with successive correct answers", () => {
  let row = null as Parameters<typeof review>[0];
  let now = T0;
  const intervals: number[] = [];
  for (let i = 0; i < 5; i++) {
    const r = review(row, true, now, null);
    intervals.push(r.columns.due.getTime() - now.getTime());
    row = { ...r.columns, streak: r.streak };
    now = r.columns.due;
  }
  assert.ok(intervals[4] > intervals[2] && intervals[2] > intervals[0]);
  assert.ok(isAnchored(row!.streak, 3));
});

test("clampToDeadline keeps reviews before the exam", () => {
  const deadline = new Date(T0.getTime() + 5 * day);
  assert.equal(clampToDeadline(new Date(T0.getTime() + 2 * day), deadline, T0).getTime(), T0.getTime() + 2 * day);
  assert.equal(clampToDeadline(new Date(T0.getTime() + 20 * day), deadline, T0).getTime(), T0.getTime() + 4 * day);
  const soon = new Date(T0.getTime() + 6 * 60 * 60 * 1000);
  assert.equal(clampToDeadline(new Date(T0.getTime() + 3 * day), soon, T0).getTime(), T0.getTime() + 3 * 60 * 60 * 1000);
  // Past deadline: FSRS is left alone.
  const past = new Date(T0.getTime() - day);
  assert.equal(clampToDeadline(new Date(T0.getTime() + 9 * day), past, T0).getTime(), T0.getTime() + 9 * day);
});

test("isDue counts learning cards a few minutes early", () => {
  const in10min = new Date(T0.getTime() + 10 * 60 * 1000);
  assert.equal(isDue({ due: in10min, state: 1 }, T0), true);
  assert.equal(isDue({ due: in10min, state: 2 }, T0), false);
  assert.equal(isDue({ due: T0, state: 2 }, T0), true);
});



test("forecast buckets overdue + new into today and spreads the rest", () => {
  const now = new Date("2026-03-10T15:00:00Z"); // 11:00 in Québec
  const f = forecast(
    [new Date("2026-03-01T12:00:00Z"), new Date("2026-03-10T20:00:00Z"), new Date("2026-03-12T15:00:00Z"), new Date("2026-04-30T12:00:00Z")],
    2,
    now,
  );
  assert.equal(f.length, 7);
  assert.equal(f[0].count, 4); // 1 overdue + 1 later today + 2 new
  assert.equal(f[2].count, 1);
  assert.equal(f.reduce((s, d) => s + d.count, 0), 5); // the far-future card is outside the window
});

test("pickNext: overdue, then new, then learning cards; avoids the last question", () => {
  const qs = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
  const min = 60 * 1000;
  const cards = new Map([
    ["a", { due: new Date(T0.getTime() + 10 * min), state: 1 }], // learning, back in 10 min
    ["b", { due: new Date(T0.getTime() - min), state: 2 }], // overdue
    ["d", { due: new Date(T0.getTime() + 3 * day), state: 2 }], // not due
  ]);
  assert.equal(pickNext(qs, cards, T0, null, false)?.id, "b");
  assert.equal(pickNext(qs, cards, T0, "b", false)?.id, "c");
  const onlyLearning = new Map([...cards].filter(([k]) => k !== "b"));
  assert.equal(pickNext(qs.filter((q) => q.id !== "c" && q.id !== "b"), onlyLearning, T0, null, false)?.id, "a");
  // Nothing due and not ahead → the learning card "a" is still offered; "d" only in ahead mode.
  assert.equal(pickNext([{ id: "d" }], cards, T0, null, false), null);
  assert.equal(pickNext([{ id: "d" }], cards, T0, null, true)?.id, "d");
  // Last question is served again only if it is the only one left.
  assert.equal(pickNext([{ id: "b" }], cards, T0, "b", false)?.id, "b");
});

test("dailyActivity and activeStreak", () => {
  const now = new Date("2026-03-10T15:00:00Z");
  const h = 3600e3;
  const logs = [
    { reviewedAt: new Date(now.getTime() - h), correct: true },
    { reviewedAt: new Date(now.getTime() - 2 * h), correct: false },
    { reviewedAt: new Date(now.getTime() - 24 * h), correct: true },
    { reviewedAt: new Date(now.getTime() - 30 * 24 * h), correct: true }, // outside window
  ];
  const days = dailyActivity(logs, now);
  assert.equal(days.length, 14);
  assert.deepEqual([days[13].correct, days[13].wrong], [1, 1]);
  assert.equal(days[12].correct, 1);
  const active = new Set(logs.map((l) => dayKey(l.reviewedAt)));
  assert.equal(activeStreak(active, now), 2);
  // Nothing today yet: streak counted up to yesterday.
  assert.equal(activeStreak(new Set([dayKey(new Date(now.getTime() - 24 * h))]), now), 1);
  assert.equal(activeStreak(new Set(), now), 0);
});
