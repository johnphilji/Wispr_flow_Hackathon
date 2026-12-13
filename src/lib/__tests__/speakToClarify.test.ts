/** Spoken clarification answers: yes/no, "not recorded", dates that are read back. */

import { describe, expect, test } from "vitest";
import { handleAnswer, start, type DialogueState } from "../dialogue";
import { detectIntent } from "../spokenIntent";
import { parseSpokenDate } from "../spokenDate";
import { addDaysISO, todayISO } from "../dates";
import { extractDraft } from "../extract";
import type { AppLang } from "../lang";

const NOW = new Date(2026, 11, 12, 10, 0, 0); // Saturday 12 Dec 2026

describe("spoken yes / no / not recorded", () => {
  test.each([
    ["Haan", "yes"], ["haan ji", "yes"], ["Haan, sahi hai.", "yes"], ["theek hai", "yes"],
    ["हाँ", "yes"], ["हां जी सही है", "yes"], ["होय", "yes"], ["हो, बरोबर आहे", "yes"], ["Yes, that's right", "yes"],
    ["Nahi", "no"], ["nahi galat hai", "no"], ["sahi nahi hai", "no"], ["नहीं", "no"], ["नाही", "no"], ["not right", "no"],
    ["pata nahi", "not_recorded"], ["nahi pata", "not_recorded"], ["check nahi hua", "not_recorded"],
    ["पता नहीं", "not_recorded"], ["माहीत नाही", "not_recorded"], ["not recorded", "not_recorded"], ["I don't know", "not_recorded"],
    ["haan nahi", null], ["nahi, 56 kilo", null], ["parso", null], ["", null],
  ] as const)("%s -> %s", (said, expected) => {
    expect(detectIntent(said)).toBe(expected);
  });
});

describe("spoken dates", () => {
  test.each([
    ["Parso", "2026-12-14"], ["kal", "2026-12-13"], ["परसों", "2026-12-14"], ["उद्या", "2026-12-13"], ["परवा", "2026-12-14"],
    ["agle hafte", "2026-12-19"], ["teen din baad", "2026-12-15"], ["3 दिवसांनी", "2026-12-15"],
    ["somvar ko", "2026-12-14"], ["मंगळवार", "2026-12-15"], ["20 December", "2026-12-20"], ["5 January", "2027-01-05"],
    ["15 tareekh ko", "2026-12-15"], ["10 तारीख", "2027-01-10"], ["20/12", "2026-12-20"], ["2026-12-25", "2026-12-25"],
    ["7", "2026-12-19"], ["kal nahi, parso", "2026-12-14"],
  ])("%s -> %s", (said, iso) => {
    expect(parseSpokenDate(said, NOW)).toMatchObject({ kind: "date", iso });
  });

  test.each(["agle mahine", "baad mein", "kuch din baad", "अगले महीने", "नंतर"])(
    "%s is vague and never becomes a date",
    (said) => expect(parseSpokenDate(said, NOW).kind).toBe("vague")
  );

  test("two dates without a correction are returned as a choice", () => {
    expect(parseSpokenDate("kal ya parso", NOW)).toEqual({
      kind: "several",
      dates: ["2026-12-13", "2026-12-14"],
    });
  });

  test("today or a past date is refused", () => {
    expect(parseSpokenDate("aaj", NOW).kind).toBe("not_future");
    expect(parseSpokenDate("2026-12-01", NOW).kind).toBe("not_future");
  });
});

const COMPLETE =
  "Sunita ke ghar gayi. Aathva mahina. Wajan 54 kilo. Iron ki goli di. Hemoglobin 10.5.";

function askingNextVisit(lang: AppLang = "hinglish"): DialogueState {
  const { values, meta } = extractDraft(COMPLETE, lang);
  const s = start({ transcript: COMPLETE, input_mode: "microphone", lang, values, meta }).state;
  expect(s.currentField).toBe("next_visit");
  return s;
}

describe("next visit conversation", () => {
  const dayAfterTomorrow = addDaysISO(todayISO(), 2);

  test("Parso -> read back -> Haan confirms and finishes", () => {
    const a = handleAnswer(askingNextVisit(), "Parso.");
    expect(a.state.pending?.kind).toBe("confirm_date");
    expect(a.state.draft.values.next_visit).toBe(dayAfterTomorrow);
    expect(a.state.draft.meta.next_visit.status).toBe("assumed");
    expect(a.messages[1].text).toContain("Sahi hai?");

    const b = handleAnswer(a.state, "Haan.");
    expect(b.state.draft.meta.next_visit).toMatchObject({ status: "confirmed", source_phrase: "Parso." });
    expect(b.state.done).toBe(true);
  });

  test("works in Marathi and English, with questions in that language", () => {
    const mr = handleAnswer(askingNextVisit("mr"), "परवा");
    expect(mr.messages[1].text).toContain("बरोबर आहे का?");
    expect(handleAnswer(mr.state, "होय").state.draft.meta.next_visit.status).toBe("confirmed");

    const en = handleAnswer(askingNextVisit("en"), "tomorrow");
    expect(en.messages[1].text).toContain("Is that right?");
    expect(handleAnswer(en.state, "yes").state.done).toBe(true);
  });

  test("Nahi drops the date and asks again", () => {
    const a = handleAnswer(askingNextVisit(), "kal");
    const b = handleAnswer(a.state, "Nahi");
    expect(b.state.draft.values.next_visit).toBeUndefined();
    expect(b.state.draft.meta.next_visit.status).toBe("missing");
    expect(b.state.currentField).toBe("next_visit");
    expect(b.state.pending).toBeUndefined();
  });

  test("Nahi, parso replaces the date and reads the new one back", () => {
    const a = handleAnswer(askingNextVisit(), "kal");
    const b = handleAnswer(a.state, "nahi, parso");
    expect(b.state.pending?.kind).toBe("confirm_date");
    expect(b.state.draft.values.next_visit).toBe(dayAfterTomorrow);
    expect(b.state.draft.meta.next_visit.status).toBe("assumed");
  });

  test("a vague date asks for the exact day and stores nothing", () => {
    const a = handleAnswer(askingNextVisit(), "agle mahine");
    expect(a.state.draft.values.next_visit).toBeUndefined();
    expect(a.state.pending).toBeUndefined();
    expect(a.messages[1].text).toContain("agle mahine");
    expect(a.messages[1].chips?.length).toBe(3);
    // A chip is still read back before it counts
    const b = handleAnswer(a.state, a.messages[1].chips![0].value);
    expect(b.state.pending?.kind).toBe("confirm_date");
  });

  test("an unrelated reply keeps the question open", () => {
    const a = handleAnswer(askingNextVisit(), "parso");
    const b = handleAnswer(a.state, "acha suno");
    expect(b.state.pending?.kind).toBe("confirm_date");
    expect(b.state.draft.meta.next_visit.status).toBe("assumed");
  });

  test("pata nahi leads to an explicit not recorded", () => {
    const a = handleAnswer(askingNextVisit(), "pata nahi");
    expect(a.state.pending?.kind).toBe("confirm_not_recorded");
    const b = handleAnswer(a.state, "haan");
    expect(b.state.draft.meta.next_visit.status).toBe("not_recorded");
    expect(b.state.draft.values.next_visit).toBeUndefined();
  });
});

describe("other spoken answers", () => {
  function asking(transcript: string) {
    const { values, meta } = extractDraft(transcript, "hinglish");
    return start({ transcript, input_mode: "microphone", lang: "hinglish", values, meta }).state;
  }

  test("54 nahi, 56 answers the weight question with 56", () => {
    const s = asking("Sunita ke ghar gayi. Aathva mahina. Iron ki goli di.");
    expect(s.currentField).toBe("weight_kg");
    expect(handleAnswer(s, "54 nahi, 56").state.draft.values.weight_kg).toBe(56);
    expect(handleAnswer(s, "54 56").state.draft.values.weight_kg).toBeUndefined();
  });

  test("iron: haan di hai / nahi di / pata nahi", () => {
    const s = asking("Sunita ke ghar gayi. Aathva mahina. Wajan 54 kilo.");
    expect(s.currentField).toBe("iron_given");
    expect(handleAnswer(s, "haan di hai").state.draft.values.iron_given).toBe(true);
    expect(handleAnswer(s, "nahi di").state.draft.values.iron_given).toBe(false);
    expect(handleAnswer(s, "नहीं दी").state.draft.values.iron_given).toBe(false);
    expect(handleAnswer(s, "pata nahi").state.pending?.kind).toBe("confirm_not_recorded");
  });

  test("a confirmed value is not changed by an answer about something else", () => {
    const s = askingNextVisit();
    s.draft.meta.weight_kg = { status: "confirmed" };
    s.draft.values.weight_kg = 57;
    const a = handleAnswer(s, "wajan 60 kilo");
    expect(a.state.draft.values.weight_kg).toBe(57);
  });

  test("yes to a typo check can be replaced by the right value", () => {
    const s = asking("Sunita ke ghar gayi. Aathva mahina. Iron ki goli di.");
    const a = handleAnswer(s, "540");
    expect(a.state.pending?.kind).toBe("confirm_typo");
    const b = handleAnswer(a.state, "nahi, 54 kilo");
    expect(b.state.draft.values.weight_kg).toBe(54);
    expect(b.state.draft.meta.weight_kg.status).toBe("confirmed");
  });
});
