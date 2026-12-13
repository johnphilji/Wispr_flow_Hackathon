import { expect, test } from "vitest";
import { extractDraft, findMentions } from "../extract";

const name = (say: string) => {
  const draft = extractDraft(say, "en").values.woman_name;
  const live = findMentions(say).find((m) => m.field === "woman_name");
  expect(live?.value).toBe(draft); // Step 1 and the saved draft read the same name
  if (live) expect(say.slice(live.start, live.end)).toBe(live.phrase);
  return draft;
};

test("a name said in plain English", () => {
  expect(name("Today I visited Meera Joshi. Seventh month. Weight 54 kg.")).toBe("Meera Joshi");
  expect(name("today i visited meera seventh month weight 54 kg")).toBe("Meera");
  expect(name("Her name is Meera, weight 54 kg")).toBe("Meera");
  expect(name("I went to Meera's house today")).toBe("Meera");
  expect(name("I visited Sunita Devi today")).toBe("Sunita Devi");
});

test("other words after 'visited' are never a name", () => {
  for (const say of ["I visited the house today", "I visited her today, weight 54 kg", "visited three homes", "I met pregnant women", "visited anganwadi"])
    expect(name(say)).toBeUndefined();
});
