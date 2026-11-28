import { test } from "node:test";
import assert from "node:assert/strict";
import { formatFromNow, parseDateInput, toDateInput } from "./format";

const now = new Date("2026-03-10T15:00:00Z");
const at = (ms: number) => new Date(now.getTime() + ms);

test("formatFromNow handles past and future", () => {
  assert.equal(formatFromNow(at(-120e3), now), "il y a 2 minutes");
  assert.equal(formatFromNow(at(10 * 60e3), now), "dans 10 minutes");
  assert.equal(formatFromNow(at(-10e3), now), "à l'instant");
  assert.equal(formatFromNow(at(-3 * 3600e3), now), "il y a 3 heures");
  assert.equal(formatFromNow(at(24 * 3600e3), now), "demain");
});

test("date input round-trip", () => {
  assert.equal(toDateInput(parseDateInput("2026-12-08")), "2026-12-08");
  assert.equal(parseDateInput("08/12/2026"), null);
});
