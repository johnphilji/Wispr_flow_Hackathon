/** The sentences spoken on stage (docs/DEMO-SCRIPT.md): everything is filled and the date needs no extra tap. */
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createInitialLiveState, reconcile } from "../live/reconcile";

const DAY = "2026-12-13";
const script = readFileSync("docs/DEMO-SCRIPT.md", "utf8").replace(/\r?\n/g, " ");

test.each(["Hindi", "English"])("%s demo sentence", (name) => {
  const text = script.split(`**${name}:** "`)[1].split('"')[0];
  const { fields } = reconcile(createInitialLiveState(DAY), { kind: "final", text, t: 1 }, DAY);
  expect(fields.visit_date).toMatchObject({ value: DAY, status: "settled" });
  expect(fields.weight_kg).toMatchObject({ value: 54, status: "corrected" });
  expect(fields.blood_pressure.value).toBe("148/96");
  expect(fields.hemoglobin.value).toBe(6.8);
  expect(fields.pregnancy_month.value).toBe(8);
});
