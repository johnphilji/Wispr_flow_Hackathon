/** Due-list voice commands and the household name matching they rely on. */

import { describe, expect, test } from "vitest";
import { answerWorklistCommand, parseWorklistCommand } from "../worklistVoice";
import { findHouseholdsByName, nameFits } from "../nameMatch";
import type { DueItem } from "../dueList";
import type { HouseholdProfile } from "../types";

const home = (id: string, name: string, village?: string): HouseholdProfile => ({
  id, name, normalized_name: name.toLowerCase(), village, created_at: "", updated_at: "",
});
const item = (household_name: string, bucket: DueItem["bucket"]): DueItem => ({
  key: `${household_name}-${bucket}`, kind: "followup", household_id: household_name, household_name, bucket, is_demo: false,
});

describe("what was asked", () => {
  test.each([
    ["Aaj ke pending follow-ups batao.", "today"],
    ["आज के पेंडिंग फॉलो अप बताओ", "today"],
    ["आजची कामे सांगा", "today"],
    ["What is due today?", "today"],
    ["Overdue follow-ups batao.", "overdue"],
    ["ओवरड्यू फॉलो अप बताओ", "overdue"],
    ["Is hafte ka kaam batao", "week"],
  ])("%s", (said, scope) => {
    expect(parseWorklistCommand(said)).toEqual({ kind: "list", scope });
  });

  test.each([
    ["Sunita ka visit shuru karo.", "Sunita"],
    ["सुनीता का विजिट शुरू करो।", "सुनीता"],
    ["सुनीताची भेट सुरू करा", "सुनीता"],
    ["Start visit for Kamla Devi", "Kamla Devi"],
  ])("%s", (said, name) => {
    expect(parseWorklistCommand(said)).toEqual({ kind: "start_visit", name });
  });

  test.each(["", "mausam kaisa hai", "visit shuru karo"])("%s is not guessed", (said) => {
    expect(parseWorklistCommand(said).kind).toBe("unknown");
  });
});

describe("names across scripts", () => {
  test.each([
    ["सुनीता", "Sunita Sharma"], ["कमला", "Kamla Devi"], ["कमला देवी", "Kamla Devi"], ["पूजा वर्मा", "Pooja Verma"],
    ["sunita", "Sunita Sharma"], ["Sunita ji", "Sunita Sharma"], ["Puja", "Pooja Verma"], ["Sunita", "सुनीता शर्मा"],
  ])("%s fits %s", (said, saved) => expect(nameFits(said, saved)).toBe(true));

  test.each([["Sunita", "Kamla Devi"], ["Sunita Verma", "Sunita Sharma"], ["", "Sunita"], ["Rita", "Sunita"]])(
    "%s does not fit %s",
    (said, saved) => expect(nameFits(said, saved)).toBe(false)
  );
});

describe("answers", () => {
  const items = [item("A", "overdue"), item("B", "today"), item("C", "week"), item("D", "later")];
  const homes = [home("1", "Sunita Sharma", "Rampur"), home("2", "Sunita Yadav"), home("3", "Kamla Devi")];
  const ask = (text: string, hs = homes) => answerWorklistCommand(parseWorklistCommand(text), items, hs);

  test("lists come from the existing due list buckets", () => {
    const names = (a: ReturnType<typeof ask>) => (a.kind === "list" ? a.items.map((i) => i.household_name) : a.kind);
    expect(names(ask("aaj ka kaam batao"))).toEqual(["B"]);
    expect(names(ask("overdue batao"))).toEqual(["A"]);
    expect(names(ask("is hafte ka kaam"))).toEqual(["B", "C"]);
  });

  test("one match starts; several matches ask; none is said plainly", () => {
    expect(ask("Kamla ka visit shuru karo")).toMatchObject({ kind: "start", household: { id: "3" } });
    const many = ask("Sunita ka visit shuru karo");
    expect(many.kind === "choose" && many.households.map((h) => h.id)).toEqual(["1", "2"]);
    expect(ask("Rekha ka visit shuru karo")).toEqual({ kind: "not_found", name: "Rekha" });
  });

  test("a name that only sounds similar is offered, never opened", () => {
    expect(findHouseholdsByName("Sumita", homes).exact).toBe(false);
    expect(ask("Sumita ka visit shuru karo").kind).toBe("choose");
  });
});
