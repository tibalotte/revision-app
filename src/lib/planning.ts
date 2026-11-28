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
