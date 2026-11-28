import { z } from "zod";

/**
 * Question types, their type-specific `data` payloads, and answer grading.
 * Pure module: used by server actions (validation) and by client components (practice player).
 */

export const QUESTION_TYPES = ["MCQ", "FLASHCARD", "OPEN", "CLOZE", "MATCHING"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const TYPE_LABELS: Record<QuestionType, string> = {
  MCQ: "QCM",
  FLASHCARD: "Flashcard",
  OPEN: "Question ouverte",
  CLOZE: "Texte à trous",
  MATCHING: "Association",
};

export const TYPE_HELP: Record<QuestionType, string> = {
  MCQ: "Une question et plusieurs propositions ; cochez la ou les bonnes réponses.",
  FLASHCARD: "Recto / verso : l'élève réfléchit, retourne la carte et indique s'il savait.",
  OPEN: "L'élève tape sa réponse ; elle est comparée aux réponses acceptées (sans tenir compte des majuscules ni des accents).",
  CLOZE: "Écrivez le texte et mettez chaque trou entre doubles accolades : {{réponse}}. Plusieurs réponses acceptées : {{chat|chats}}.",
  MATCHING: "Des paires à reconstituer : l'élève associe chaque élément de gauche à celui de droite.",
};

const text = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);

export const dataSchemas = {
  MCQ: z.object({
    choices: z
      .array(z.object({ text: text(300, "Une proposition est vide."), correct: z.boolean() }))
      .min(2, "Ajoutez au moins 2 propositions.")
      .max(8, "8 propositions au maximum.")
      .refine((c) => c.some((x) => x.correct), "Cochez au moins une bonne réponse."),
  }),
  FLASHCARD: z.object({ back: text(2000, "Le verso de la carte est vide.") }),
  OPEN: z.object({
    acceptedAnswers: z
      .array(text(300, "Une réponse acceptée est vide."))
      .min(1, "Indiquez au moins une réponse acceptée.")
      .max(10),
  }),
  CLOZE: z.object({}),
  MATCHING: z.object({
    pairs: z
      .array(z.object({ left: text(200, "Un élément de gauche est vide."), right: text(200, "Un élément de droite est vide.") }))
      .min(2, "Ajoutez au moins 2 paires.")
      .max(10, "10 paires au maximum."),
  }),
} satisfies Record<QuestionType, z.ZodType>;

export type QuestionData = {
  MCQ: z.infer<typeof dataSchemas.MCQ>;
  FLASHCARD: z.infer<typeof dataSchemas.FLASHCARD>;
  OPEN: z.infer<typeof dataSchemas.OPEN>;
  CLOZE: z.infer<typeof dataSchemas.CLOZE>;
  MATCHING: z.infer<typeof dataSchemas.MATCHING>;
};

export type QuestionInput = {
  [T in QuestionType]: { type: T; prompt: string; explanation?: string; data: QuestionData[T] };
}[QuestionType];

const BLANK = /\{\{([^{}]+)\}\}/g;

/** Splits a cloze text into literal segments and blanks (each blank = list of accepted answers). */
export function parseCloze(source: string): { parts: string[]; blanks: string[][] } {
  const parts: string[] = [];
  const blanks: string[][] = [];
  let last = 0;
  for (const m of source.matchAll(BLANK)) {
    parts.push(source.slice(last, m.index));
    blanks.push(m[1].split("|").map((a) => a.trim()).filter(Boolean));
    last = m.index! + m[0].length;
  }
  parts.push(source.slice(last));
  return { parts, blanks };
}

/** One-line summary of a question for lists (cloze blanks shown as "___"). */
export function summarizePrompt(type: QuestionType, prompt: string) {
  const flat = type === "CLOZE" ? prompt.replace(BLANK, "___") : prompt;
  return flat.replace(/\s+/g, " ").trim();
}

const questionSchema = z.object({
  type: z.enum(QUESTION_TYPES),
  prompt: text(4000, "L'énoncé est vide."),
  explanation: z.string().trim().max(2000).optional(),
  data: z.unknown(),
});

/** Validates a question coming from the editor. Returns a French error message on failure. */
export function validateQuestion(raw: unknown): { ok: true; value: QuestionInput } | { ok: false; error: string } {
  const base = questionSchema.safeParse(raw);
  if (!base.success) return { ok: false, error: base.error.issues[0].message };
  const { type, prompt, explanation } = base.data;
  const data = dataSchemas[type].safeParse(base.data.data);
  if (!data.success) return { ok: false, error: data.error.issues[0].message };
  if (type === "CLOZE") {
    const { blanks } = parseCloze(prompt);
    if (blanks.length === 0) return { ok: false, error: "Ajoutez au moins un trou : {{réponse}}." };
    if (blanks.some((b) => b.length === 0)) return { ok: false, error: "Un trou ne contient aucune réponse." };
  }
  return {
    ok: true,
    value: { type, prompt, explanation: explanation || undefined, data: data.data } as QuestionInput,
  };
}

/** Case-, accent-, punctuation- and whitespace-insensitive comparison key. */
export function normalizeAnswer(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matchesAny(given: string, accepted: string[]) {
  const g = normalizeAnswer(given);
  return g.length > 0 && accepted.some((a) => normalizeAnswer(a) === g);
}

export type Answer =
  | { type: "MCQ"; selected: number[] }
  | { type: "FLASHCARD"; known: boolean }
  | { type: "OPEN"; text: string }
  | { type: "CLOZE"; blanks: string[] }
  | { type: "MATCHING"; rightForLeft: number[] };

/** Grades an answer. For MATCHING, `rightForLeft[i]` is the index of the pair whose right side was chosen for left i. */
export function gradeAnswer(q: QuestionInput, a: Answer): boolean {
  if (q.type !== a.type) return false;
  switch (q.type) {
    case "MCQ": {
      const sel = new Set((a as Extract<Answer, { type: "MCQ" }>).selected);
      return q.data.choices.every((c, i) => c.correct === sel.has(i));
    }
    case "FLASHCARD":
      return (a as Extract<Answer, { type: "FLASHCARD" }>).known;
    case "OPEN":
      return matchesAny((a as Extract<Answer, { type: "OPEN" }>).text, q.data.acceptedAnswers);
    case "CLOZE": {
      const given = (a as Extract<Answer, { type: "CLOZE" }>).blanks;
      return parseCloze(q.prompt).blanks.every((acc, i) => matchesAny(given[i] ?? "", acc));
    }
    case "MATCHING": {
      const r = (a as Extract<Answer, { type: "MATCHING" }>).rightForLeft;
      return q.data.pairs.every((_, i) => r[i] === i);
    }
  }
}

/** Default payload when creating a new question of a given type in the editor. */
export function emptyQuestion(type: QuestionType): QuestionInput {
  switch (type) {
    case "MCQ":
      return { type, prompt: "", data: { choices: [{ text: "", correct: true }, { text: "", correct: false }] } };
    case "FLASHCARD":
      return { type, prompt: "", data: { back: "" } };
    case "OPEN":
      return { type, prompt: "", data: { acceptedAnswers: [""] } };
    case "CLOZE":
      return { type, prompt: "", data: {} };
    case "MATCHING":
      return { type, prompt: "", data: { pairs: [{ left: "", right: "" }, { left: "", right: "" }] } };
  }
}

/* ------------------------------------------------------------------ */
/* Student-facing view: graded on the server, so no answers are sent. */
/* ------------------------------------------------------------------ */

export type PublicQuestion = { id: string; explanation?: never } & (
  | { type: "MCQ"; prompt: string; choices: string[]; multiple: boolean }
  | { type: "FLASHCARD"; prompt: string; back: string }
  | { type: "OPEN"; prompt: string }
  | { type: "CLOZE"; parts: string[] }
  | { type: "MATCHING"; prompt: string; lefts: string[]; rights: string[] }
);

/** Strips everything that would reveal the answer. `shuffle` is injected so callers control randomness. */
export function toPublicQuestion(id: string, q: QuestionInput, shuffle: <T>(a: T[]) => T[]): PublicQuestion {
  switch (q.type) {
    case "MCQ":
      return {
        id,
        type: q.type,
        prompt: q.prompt,
        choices: q.data.choices.map((c) => c.text),
        multiple: q.data.choices.filter((c) => c.correct).length > 1,
      };
    case "FLASHCARD":
      // The back is shown so the student can self-assess; nothing to hide.
      return { id, type: q.type, prompt: q.prompt, back: q.data.back };
    case "OPEN":
      return { id, type: q.type, prompt: q.prompt };
    case "CLOZE":
      return { id, type: q.type, parts: parseCloze(q.prompt).parts };
    case "MATCHING":
      return {
        id,
        type: q.type,
        prompt: q.prompt,
        lefts: q.data.pairs.map((p) => p.left),
        rights: shuffle(q.data.pairs.map((p) => p.right)),
      };
  }
}

/** What the review player sends. MATCHING sends the chosen right-hand text for each left item. */
export type SubmittedAnswer =
  | Exclude<Answer, { type: "MATCHING" }>
  | { type: "MATCHING"; chosen: string[] };

export function gradeSubmitted(q: QuestionInput, a: SubmittedAnswer): boolean {
  if (a.type !== "MATCHING") return gradeAnswer(q, a);
  if (q.type !== "MATCHING") return false;
  const rightForLeft = q.data.pairs.map((p, i) =>
    normalizeAnswer(a.chosen[i] ?? "") === normalizeAnswer(p.right) ? i : -1,
  );
  return gradeAnswer(q, { type: "MATCHING", rightForLeft });
}

const submittedSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("MCQ"), selected: z.array(z.number().int().min(0).max(20)).max(20) }),
  z.object({ type: z.literal("FLASHCARD"), known: z.boolean() }),
  z.object({ type: z.literal("OPEN"), text: z.string().max(1000) }),
  z.object({ type: z.literal("CLOZE"), blanks: z.array(z.string().max(300)).max(50) }),
  z.object({ type: z.literal("MATCHING"), chosen: z.array(z.string().max(300)).max(20) }),
]);

export function parseSubmittedAnswer(raw: unknown): SubmittedAnswer | null {
  const r = submittedSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/** Human-readable expected answer, shown after a mistake. */
export function describeExpected(q: QuestionInput): string | null {
  switch (q.type) {
    case "MCQ":
      return q.data.choices.filter((c) => c.correct).map((c) => c.text).join(" ; ");
    case "FLASHCARD":
      return null;
    case "OPEN":
      return q.data.acceptedAnswers[0];
    case "CLOZE":
      return parseCloze(q.prompt).blanks.map((b) => b[0]).join(" ; ");
    case "MATCHING":
      return q.data.pairs.map((p) => `${p.left} → ${p.right}`).join(" ; ");
  }
}
