import { test } from "node:test";
import assert from "node:assert/strict";
import { buildUserPrompt, parseAiOutput } from "./ai-questions";

const item = (over: object) => ({
  type: "MCQ",
  prompt: "",
  explanation: "",
  choices: [],
  back: "",
  acceptedAnswers: [],
  pairs: [],
  ...over,
});

test("parseAiOutput keeps valid questions and drops invalid or disallowed ones", () => {
  const text = JSON.stringify({
    questions: [
      item({ type: "MCQ", prompt: "Capitale ?", choices: [{ text: "Québec", correct: true }, { text: "Lyon", correct: false }] }),
      item({ type: "MCQ", prompt: "Sans bonne réponse", choices: [{ text: "a", correct: false }, { text: "b", correct: false }] }),
      item({ type: "CLOZE", prompt: "Le {{Saint-Laurent}} coule vers l'est.", explanation: "Voir chapitre 1." }),
      item({ type: "CLOZE", prompt: "Pas de trou." }),
      item({ type: "FLASHCARD", prompt: "Recto", back: "Verso" }),
      item({ type: "MATCHING", prompt: "Associez", pairs: [{ left: "a", right: "1" }, { left: "b", right: "2" }] }),
    ],
  });
  const r = parseAiOutput(text, ["MCQ", "CLOZE", "MATCHING"]);
  assert.deepEqual(r.questions.map((q) => q.type), ["MCQ", "CLOZE", "MATCHING"]);
  assert.equal(r.dropped, 3);
  assert.equal(r.questions[1].explanation, "Voir chapitre 1.");
  // Irrelevant fields are not carried over.
  assert.deepEqual(r.questions[0].data, { choices: [{ text: "Québec", correct: true }, { text: "Lyon", correct: false }] });
});

test("parseAiOutput survives malformed output", () => {
  assert.deepEqual(parseAiOutput("pas du json", ["MCQ"]), { questions: [], dropped: 0 });
  assert.deepEqual(parseAiOutput('{"autre": 1}', ["MCQ"]), { questions: [], dropped: 0 });
});

test("buildUserPrompt wraps the course as data", () => {
  const p = buildUserPrompt("Texte du cours", ["MCQ", "OPEN"], 5, "");
  assert.match(p, /Crée 5 questions/);
  assert.match(p, /<cours>\nTexte du cours\n<\/cours>/);
  assert.doesNotMatch(p, /Précisions/);
});
