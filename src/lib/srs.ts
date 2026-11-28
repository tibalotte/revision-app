import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card } from "ts-fsrs";

/**
 * Spaced repetition (FSRS) helpers. Pure module: no database access, so it can be unit-tested.
 */

export const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));

/** Cards in (re)learning come back within minutes; they count as due inside this window so a session can pick them up. */
export const LEARNING_WINDOW_MS = 20 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Columns stored on ReviewCard that mirror a ts-fsrs Card. */
export type CardColumns = {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: Date | null;
};

export function toCard(row: CardColumns | null, now: Date): Card {
  if (!row) return createEmptyCard(now);
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsedDays,
    scheduled_days: row.scheduledDays,
    learning_steps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as State,
    last_review: row.lastReview ?? undefined,
  };
}

export function fromCard(card: Card): CardColumns {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review ?? null,
  };
}

/**
 * Keeps a review before the deck's deadline (exam): if FSRS schedules it after the deadline,
 * bring it back one day before — or halfway to the deadline when that is less than a day away.
 */
export function clampToDeadline(due: Date, deadline: Date | null, now: Date): Date {
  if (!deadline || deadline <= now || due <= deadline) return due;
  const dayBefore = deadline.getTime() - DAY_MS;
  if (dayBefore > now.getTime()) return new Date(dayBefore);
  return new Date(now.getTime() + (deadline.getTime() - now.getTime()) / 2);
}

export type ReviewOutcome = { columns: CardColumns; streak: number; rating: Rating };

/** Applies one graded answer: correct → Good, wrong → Again. Streak counts consecutive correct answers. */
export function review(
  row: (CardColumns & { streak: number }) | null,
  correct: boolean,
  now: Date,
  deadline: Date | null,
): ReviewOutcome {
  const rating = correct ? Rating.Good : Rating.Again;
  const { card } = scheduler.next(toCard(row, now), now, rating);
  card.due = clampToDeadline(card.due, deadline, now);
  return { columns: fromCard(card), streak: correct ? (row?.streak ?? 0) + 1 : 0, rating };
}

export function isAnchored(streak: number, threshold: number) {
  return streak >= threshold;
}

/** A card is "due" when its date has passed, or soon will for cards still in (re)learning. */
export function isDue(row: Pick<CardColumns, "due" | "state">, now: Date) {
  const learning = row.state === State.Learning || row.state === State.Relearning;
  return row.due.getTime() <= now.getTime() + (learning ? LEARNING_WINDOW_MS : 0);
}

type Pickable = { id: string };
type ScheduleInfo = Pick<CardColumns, "due" | "state">;

/**
 * Next question to review, in this order:
 *   1. cards whose due date has passed (oldest first);
 *   2. new questions, in deck order;
 *   3. cards in (re)learning due within the next few minutes — so a missed question comes back
 *      after the others rather than immediately;
 *   4. with `ahead`, any remaining card, closest to its due date first (early practice).
 * The question just answered is avoided whenever another one is available.
 */
export function pickNext<Q extends Pickable>(
  questions: Q[],
  cards: Map<string, ScheduleInfo>,
  now: Date,
  excludeId: string | null,
  ahead: boolean,
): Q | null {
  const byDue = (a: Q, b: Q) => cards.get(a.id)!.due.getTime() - cards.get(b.id)!.due.getTime();
  const seen = questions.filter((q) => cards.has(q.id));
  const overdue = seen.filter((q) => cards.get(q.id)!.due <= now).sort(byDue);
  const fresh = questions.filter((q) => !cards.has(q.id));
  const soon = seen.filter((q) => cards.get(q.id)!.due > now && isDue(cards.get(q.id)!, now)).sort(byDue);
  const early = ahead ? seen.filter((q) => !isDue(cards.get(q.id)!, now)).sort(byDue) : [];
  const ordered = [...overdue, ...fresh, ...soon, ...early];
  return ordered.find((q) => q.id !== excludeId) ?? ordered[0] ?? null;
}
