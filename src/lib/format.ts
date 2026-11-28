/** Québec time zone, fixed so server and browser render the same text. */
export const APP_TIME_ZONE = "America/Toronto";

export function formatDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString("fr-CA", { timeZone: APP_TIME_ZONE, day: "numeric", month: "long", year: "numeric" });
}

/** "dans 10 minutes", "il y a 3 heures", "demain"… */
export function formatFromNow(iso: string | Date, now = new Date()) {
  const ms = new Date(iso).getTime() - now.getTime();
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  const min = Math.round(ms / 60000);
  if (min === 0) return ms >= 0 ? "dans un instant" : "à l'instant";
  if (Math.abs(min) < 60) return rtf.format(min, "minute");
  const h = Math.round(min / 60);
  if (Math.abs(h) < 24) return rtf.format(h, "hour");
  return rtf.format(Math.round(h / 24), "day");
}

/** Deadline stored at noon UTC of the chosen day, so the calendar day is the same in every Canadian time zone. */
export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toDateInput(d: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}
