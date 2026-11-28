import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gradeAnswer,
  gradeSubmitted,
  normalizeAnswer,
  parseCloze,
  parseSubmittedAnswer,
  summarizePrompt,
  toPublicQuestion,
  validateQuestion,
  type QuestionInput,
} from "./questions";

test("normalizeAnswer ignores case, accents and punctuation", () => {
  assert.equal(normalizeAnswer("  Élève, été ! "), "eleve ete");
});

test("parseCloze splits text and alternatives", () => {
  const r = parseCloze("Le {{chat|chats}} dort sur le {{tapis}}.");
  assert.deepEqual(r.parts, ["Le ", " dort sur le ", "."]);
  assert.deepEqual(r.blanks, [["chat", "chats"], ["tapis"]]);
});

test("validateQuestion rejects MCQ without a correct choice", () => {
  const r = validateQuestion({
    type: "MCQ",
    prompt: "2+2 ?",
    data: { choices: [{ text: "3", correct: false }, { text: "5", correct: false }] },
  });
  assert.equal(r.ok, false);
});

test("validateQuestion rejects cloze without blanks", () => {
  assert.equal(validateQuestion({ type: "CLOZE", prompt: "Pas de trou", data: {} }).ok, false);
});

test("validateQuestion accepts a valid matching question", () => {
  const r = validateQuestion({
    type: "MATCHING",
    prompt: "Associez",
    data: { pairs: [{ left: "H", right: "Hydrogène" }, { left: "O", right: "Oxygène" }] },
  });
  assert.equal(r.ok, true);
});

test("gradeAnswer: MCQ requires the exact set of correct choices", () => {
  const q: QuestionInput = {
    type: "MCQ",
    prompt: "Nombres pairs ?",
    data: { choices: [{ text: "2", correct: true }, { text: "3", correct: false }, { text: "4", correct: true }] },
  };
  assert.equal(gradeAnswer(q, { type: "MCQ", selected: [0, 2] }), true);
  assert.equal(gradeAnswer(q, { type: "MCQ", selected: [0] }), false);
  assert.equal(gradeAnswer(q, { type: "MCQ", selected: [0, 1, 2] }), false);
});

test("gradeAnswer: OPEN and CLOZE are tolerant to case/accents, not to empty answers", () => {
  const open: QuestionInput = { type: "OPEN", prompt: "Capitale du Québec ?", data: { acceptedAnswers: ["Québec", "Ville de Québec"] } };
  assert.equal(gradeAnswer(open, { type: "OPEN", text: "quebec" }), true);
  assert.equal(gradeAnswer(open, { type: "OPEN", text: "" }), false);
  const cloze: QuestionInput = { type: "CLOZE", prompt: "L'{{eau|H2O}} bout à {{100}} °C.", data: {} };
  assert.equal(gradeAnswer(cloze, { type: "CLOZE", blanks: ["h2o", "100"] }), true);
  assert.equal(gradeAnswer(cloze, { type: "CLOZE", blanks: ["eau"] }), false);
});

test("gradeAnswer: MATCHING needs every pair right", () => {
  const q: QuestionInput = {
    type: "MATCHING",
    prompt: "Associez",
    data: { pairs: [{ left: "a", right: "1" }, { left: "b", right: "2" }] },
  };
  assert.equal(gradeAnswer(q, { type: "MATCHING", rightForLeft: [0, 1] }), true);
  assert.equal(gradeAnswer(q, { type: "MATCHING", rightForLeft: [1, 0] }), false);
});

test("summarizePrompt hides cloze answers", () => {
  assert.equal(summarizePrompt("CLOZE", "La {{mitochondrie}}\nproduit l'{{ATP|adénosine}}."), "La ___ produit l'___.");
});



const identity = <T,>(a: T[]) => a;

test("toPublicQuestion never leaks answers", () => {
  const cases: QuestionInput[] = [
    { type: "MCQ", prompt: "?", data: { choices: [{ text: "SECRET_A", correct: true }, { text: "b", correct: false }] } },
    { type: "OPEN", prompt: "?", data: { acceptedAnswers: ["SECRET_OPEN"] } },
    { type: "CLOZE", prompt: "Le {{SECRET_CLOZE}} dort.", data: {} },
  ];
  for (const q of cases) {
    const json = JSON.stringify(toPublicQuestion("id", q, identity));
    assert.ok(!json.includes("SECRET_OPEN") && !json.includes("SECRET_CLOZE") && !json.includes("correct"), json);
  }
});

test("gradeSubmitted: matching by chosen text, robust to shuffling", () => {
  const q: QuestionInput = {
    type: "MATCHING",
    prompt: "Associez",
    data: { pairs: [{ left: "H", right: "Hydrogène" }, { left: "O", right: "Oxygène" }] },
  };
  assert.equal(gradeSubmitted(q, { type: "MATCHING", chosen: ["Hydrogène", "Oxygène"] }), true);
  assert.equal(gradeSubmitted(q, { type: "MATCHING", chosen: ["Oxygène", "Hydrogène"] }), false);
});

test("parseSubmittedAnswer rejects malformed payloads", () => {
  assert.equal(parseSubmittedAnswer({ type: "MCQ", selected: "0" }), null);
  assert.equal(parseSubmittedAnswer({ type: "NOPE" }), null);
  assert.deepEqual(parseSubmittedAnswer({ type: "OPEN", text: "x" }), { type: "OPEN", text: "x" });
});
