import { APP_TIME_ZONE } from "@/lib/format";

/** Calendar day (YYYY-MM-DD) in the app's time zone. */
export function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: APP_TIME_ZONE });
}

export type ForecastDay = { key: string; label: string; count: number };

/**
 * Reviews per day for the next `days` days. Anything already overdue and new questions count for today.
 */
export function forecast(dues: Date[], freshCount: number, now: Date, days = 7): ForecastDay[] {
  const out: ForecastDay[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const label =
      i === 0
        ? "Auj."
        : d.toLocaleDateString("fr-CA", { timeZone: APP_TIME_ZONE, weekday: "short" }).replace(".", "");
    out.push({ key: dayKey(d), label, count: 0 });
  }
  const index = new Map(out.map((d, i) => [d.key, i]));
  const today = out[0].key;
  out[0].count += freshCount;
  for (const due of dues) {
    const k = dayKey(due);
    if (k <= today) out[0].count++;
    else if (index.has(k)) out[index.get(k)!].count++;
  }
  return out;
}

export type ActivityDay = { key: string; label: string; correct: number; wrong: number };

/** Answers per day over the last `days` days (oldest first), in the app's time zone. */
export function dailyActivity(logs: { reviewedAt: Date; correct: boolean }[], now: Date, days = 14): ActivityDay[] {
  const out: ActivityDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const label = d.toLocaleDateString("fr-CA", { timeZone: APP_TIME_ZONE, day: "numeric", month: "short" }).replace(".", "");
    out.push({ key: dayKey(d), label, correct: 0, wrong: 0 });
  }
  const index = new Map(out.map((d, i) => [d.key, i]));
  for (const l of logs) {
    const i = index.get(dayKey(l.reviewedAt));
    if (i === undefined) continue;
    if (l.correct) out[i].correct++;
    else out[i].wrong++;
  }
  return out;
}

/** Consecutive days with at least one answer, ending today (or yesterday if nothing yet today). */
export function activeStreak(activeDays: Set<string>, now: Date) {
  let streak = 0;
  let cursor = now.getTime();
  if (!activeDays.has(dayKey(now))) cursor -= 24 * 60 * 60 * 1000;
  while (activeDays.has(dayKey(new Date(cursor)))) {
    streak++;
    cursor -= 24 * 60 * 60 * 1000;
  }
  return streak;
}
