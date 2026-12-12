/** The Voice Guide: which phrase means what, whole conversations, and what it refuses to do. */

import { describe, expect, test } from "vitest";
import { exactControl, parseGuideCommand } from "../guide/commands";
import { GUIDE_COPY } from "../guide/guideCopy";
import { isEcho, respond, type GuideContext, type GuideReply, type Pending } from "../guide/guide";
import type { HouseholdProfile } from "../types";

const c = GUIDE_COPY.hi;
const home = (id: string, name: string, village?: string): HouseholdProfile => ({
  id, name, village, normalized_name: name.toLowerCase(), created_at: "", updated_at: "",
});
const sunita = home("h1", "Sunita Sharma", "Rampur");
const kamla = home("h2", "Kamla Devi");

const ctx = (over: Partial<GuideContext> = {}): GuideContext => ({
  copy: c,
  households: [sunita, kamla],
  items: [],
  focus: null,
  lastSaid: "",
  describePrevious: (h) => (h.id === "h1" ? "Sunita Sharma, pichhli visit 12 Nov 2026." : null),
  itemLine: (i) => i.household_name,
  draft: null,
  onVisitPage: false,
  canSave: false,
  saveBlocked: null,
  canNext: false,
  canCorrect: false,
  canRepeat: false,
  ...over,
});
/** Says each line in turn and returns every reply. */
function talk(lines: string[], context = ctx()): GuideReply[] {
  let pending: Pending | null = null;
  let lastSaid = "";
  return lines.map((line) => {
    const r = respond(line, pending, { ...context, lastSaid });
    pending = r.pending;
    if (r.say) lastSaid = r.say;
    return r;
  });
}
const last = <T,>(a: T[]) => a[a.length - 1];

describe("required commands", () => {
  const cases: Array<[string, object]> = [
    ["Naya ghar shuru karo", { kind: "new_household" }],
    ["Naya household banao", { kind: "new_household" }],
    ["नया घर शुरू करो", { kind: "new_household" }],
    ["नवीन घर सुरू करा", { kind: "new_household" }],
    ["Sunita ka ghar kholo", { kind: "open_household", name: "sunita" }],
    ["Sunita ke ghar jaana hai.", { kind: "open_household", name: "sunita" }],
    ["सुनीता का घर खोलो", { kind: "open_household", name: "सुनीता" }],
    ["सुनीताचे घर उघडा", { kind: "open_household", name: "सुनीता" }],
    ["Open Sunita's house", { kind: "open_household", name: "sunita" }],
    ["Pichhli visit batao", { kind: "previous_visit", name: "" }],
    ["पिछली विजिट बताओ", { kind: "previous_visit", name: "" }],
    ["Kamla ki pichhli visit batao", { kind: "previous_visit", name: "kamla" }],
    ["Aaj ke pending kaam batao", { kind: "list", scope: "today", open: false }],
    ["आज के पेंडिंग काम बताओ", { kind: "list", scope: "today", open: false }],
    ["Overdue follow-ups dikhao", { kind: "list", scope: "overdue", open: true }],
    ["Visit shuru karo", { kind: "start_visit", name: "" }],
    ["विजिट शुरू करो", { kind: "start_visit", name: "" }],
    ["भेट सुरू करा", { kind: "start_visit", name: "" }],
    ["Visit band karo", { kind: "end_visit" }],
    ["Wapas dashboard par jao", { kind: "page", page: "dashboard" }],
    ["Follow-ups kholo", { kind: "page", page: "followups" }],
    ["Isko badlo", { kind: "change" }],
    ["इसको बदलो", { kind: "change" }],
    ["Dobara bolo", { kind: "repeat" }],
    ["Save karo", { kind: "save" }],
    ["सेव करो", { kind: "save" }],
    ["जतन करा", { kind: "save" }],
    ["Cancel karo", { kind: "cancel" }],
  ];
  test.each(cases)("%s", (said, expected) => {
    expect(parseGuideCommand(said)).toEqual(expected);
  });

  test("unclear speech is never turned into a command", () => {
    for (const said of ["", "hmm", "uska vajan chappan kilo hai", "kal baarish hogi", "अच्छा मौसम"]) {
      expect(parseGuideCommand(said)).toEqual({ kind: "unknown" });
    }
  });

  test("ordinary visit sentences are not control phrases", () => {
    for (const said of ["iron ki goli save karke rakhi hai", "visit ke baad dawa band karo", "wajan badlo mat", "bas itna hi pregnant hai"]) {
      expect(exactControl(said)).toBeNull();
    }
  });
});

describe("conversations", () => {
  test("the example from the brief, start to finish", () => {
    const [found, previous, start] = talk(["Sunita ke ghar jaana hai.", "Haan.", "Visit shuru karo."]);
    expect(found.say).toBe(c.found("Sunita Sharma"));
    expect(found.effect).toEqual({ kind: "navigate", href: "/households/view?id=h1" });
    expect(previous.say).toContain("pichhli visit 12 Nov 2026");
    expect(start).toMatchObject({ say: c.beginSpeaking, effect: { kind: "dictate", householdId: "h1" } });
  });

  test("two Sunitas: asks, accepts a name or a village, never picks", () => {
    const two = ctx({ households: [sunita, home("h3", "Sunita Devi", "Sonpur"), kamla] });
    const [which] = talk(["Sunita ka ghar kholo"], two);
    expect(which.effect).toBeUndefined();
    expect(which.options).toEqual(["Sunita Sharma (Rampur)", "Sunita Devi (Sonpur)"]);
    expect(last(talk(["Sunita ka ghar kholo", "Sonpur wali"], two)).effect).toMatchObject({ href: "/households/view?id=h3" });
    expect(last(talk(["Sunita ka ghar kholo", "Sunita Sharma"], two)).effect).toMatchObject({ href: "/households/view?id=h1" });
    const still = last(talk(["Sunita ka ghar kholo", "Sunita"], two));
    expect(still.effect).toBeUndefined();
    expect(still.pending?.kind).toBe("choose");
  });

  test("a name that only sounds similar is checked first", () => {
    const [asked, yes] = talk(["Sunitra ka ghar kholo", "haan"]);
    expect(asked.say).toBe(c.didYouMean("Sunita Sharma (Rampur)"));
    expect(asked.effect).toBeUndefined();
    expect(yes.effect).toMatchObject({ kind: "navigate" });
    expect(talk(["Rukmini ka ghar kholo"])[0].effect).toBeUndefined();
  });

  test("a new household is created only after yes", () => {
    const steps = talk(["Naya ghar shuru karo", "uska naam Meena Rao hai", "Sonpur", "hmm pata hai kya", "haan"]);
    expect(steps.slice(0, 4).every((s) => s.effect === undefined)).toBe(true);
    expect(steps[2].say).toBe(c.newConfirm("Meena Rao", "Sonpur"));
    expect(steps[4].effect).toEqual({ kind: "create_household", name: "Meena Rao", village: "Sonpur" });
    expect(last(talk(["Naya ghar shuru karo", "Meena Rao", "chhod do", "nahi"])).effect).toBeUndefined();
    expect(last(talk(["Naya ghar shuru karo", "cancel karo"]))).toMatchObject({ pending: null, say: c.cancelled });
  });

  test("an existing name is offered before making a twin", () => {
    const [, exists, opened] = talk(["Naya ghar shuru karo", "Sunita Sharma", "haan"]);
    expect(exists.say).toBe(c.newExists("Sunita Sharma (Rampur)"));
    expect(opened.effect).toMatchObject({ href: "/households/view?id=h1" });
    const twin = last(talk(["Naya ghar shuru karo", "Sunita Sharma", "nahi", "Sonpur", "haan"]));
    expect(twin.effect).toMatchObject({ kind: "create_household", village: "Sonpur" });
  });

  test("saving needs a yes; a no leads to the correction; an unclear answer does nothing", () => {
    const ready = ctx({ onVisitPage: true, canSave: true, canCorrect: true });
    expect(last(talk(["save karo"], ready)).effect).toBeUndefined();
    expect(last(talk(["save karo", "haan"], ready)).effect).toEqual({ kind: "save" });
    expect(last(talk(["save karo", "haan nahi"], ready)).effect).toBeUndefined();
    const change = talk(["save karo", "nahi", "wajan 56 kilo"], ready);
    expect(change[1].say).toBe(c.changeAsk);
    expect(change[2].effect).toEqual({ kind: "correct", text: "wajan 56 kilo" });
    const dated = ctx({ onVisitPage: true, saveBlocked: { text: "Visit ki taareekh aaj. Sahi hai?", canConfirm: true } });
    expect(last(talk(["save karo", "haan"], dated)).effect).toEqual({ kind: "confirm_date" });
  });

  test("an unfinished visit is never dropped without asking", () => {
    const other = ctx({ draft: { householdId: "h2", name: "Kamla Devi" }, onVisitPage: true });
    const start = talk(["Sunita ka visit shuru karo", "haan"], other);
    expect(start[0].say).toBe(c.otherDraft("Kamla Devi"));
    expect(start[0].effect).toBeUndefined();
    expect(start[1].effect).toMatchObject({ kind: "dictate", householdId: "h1" });
    expect(last(talk(["cancel karo"], other)).say).toBe(c.discardAsk);
    expect(last(talk(["cancel karo", "nahi"], other)).effect).toBeUndefined();
    expect(last(talk(["cancel karo", "haan"], other)).effect).toEqual({ kind: "discard" });
    expect(last(talk(["visit band karo", "haan"], other)).effect).toMatchObject({ href: "/dashboard" });
  });

  test("repeat, change of mind, and help", () => {
    const r = talk(["Sunita ka ghar kholo", "dobara bolo", "wapas dashboard par jao"]);
    expect(r[1].say).toBe(r[0].say);
    expect(r[1].pending).toEqual(r[0].pending);
    expect(r[2].effect).toMatchObject({ href: "/dashboard" });
    expect(talk(["kuch bhi"])[0].say).toBe(c.notUnderstood);
  });
});

describe("limits", () => {
  test.each([
    "Sunita ka record delete karo",
    "sab follow-ups band karo",
    "सभी काम बंद करो",
    "backup restore karo",
    "ghar hatao",
    "सुनीताचे घर हटवा",
  ])("not by voice: %s", (said) => {
    expect(talk([said, "haan"]).every((r) => r.effect === undefined)).toBe(true);
    expect(talk([said])[0].say).toBe(c.noDestructive);
  });
  test("never claims to send anything to the government", () => {
    expect(talk(["RCH portal par bhejo"])[0]).toEqual({ say: c.noGovernment, pending: null });
  });
  test("its own voice is not an answer", () => {
    expect(isEcho("kya pichhli visit ki jaankari sunni hai", c.found("Sunita Sharma"))).toBe(true);
    expect(isEcho("haan", c.found("Sunita Sharma"))).toBe(false);
  });
});
