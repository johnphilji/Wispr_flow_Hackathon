/** The Voice Guide: which phrase means what, whole conversations, and what it refuses to do. */

import { describe, expect, test } from "vitest";
import { exactControl, isNavigation, parseGuideCommand, parseMisheard } from "../guide/commands";
import { GUIDE_COPY } from "../guide/guideCopy";
import { isEcho, respond, type GuideContext, type GuideReply, type Pending } from "../guide/guide";
import type { HouseholdProfile } from "../types";
import { safetyCopy } from "../clinical/copy";
import type { DueItem } from "../dueList";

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
  safety: safetyCopy("hi"),
  referSummary: null,
  draft: null,
  onVisitPage: false,
  canSave: false,
  saveBlocked: null,
  canNext: false,
  canCorrect: false,
  formName: (f) => `[${f}]`,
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

  test("one is saved as just Sunita: saying or tapping it ends the question", () => {
    const two = ctx({ households: [sunita, home("h4", "Sunita", ""), kamla] });
    for (const said of ["Sunita", "sunitha", "Sunita.", "सुनीता", "Sunita ka ghar", "doosra wala", "second one", "दूसरा", "2"]) {
      expect(last(talk(["Sunita ka ghar kholo", said], two)).effect, said).toMatchObject({ href: "/households/view?id=h4" });
    }
    for (const said of ["Sunita Sharma (Rampur)", "Rampur wali", "Sunita Sharma", "pehla", "the first one"]) {
      expect(last(talk(["Sunita ka ghar kholo", said], two)).effect, said).toMatchObject({ href: "/households/view?id=h1" });
    }
  });

  test("homes that read the same: numbered, and first or second settles it", () => {
    const same = ctx({ households: [home("a", "Sunita", "Rampur"), home("b", "Sunita", "Rampur")] });
    const [which, again] = talk(["Sunita ka ghar kholo", "Sunita"], same);
    expect(which.options).toEqual(["1. Sunita (Rampur)", "2. Sunita (Rampur)"]);
    expect(again.effect).toBeUndefined();
    expect(again.say).toBe(c.whichNumber(["Sunita (Rampur)", "Sunita (Rampur)"]));
    for (const said of ["2. Sunita (Rampur)", "doosra"]) {
      expect(last(talk(["Sunita ka ghar kholo", "Sunita", said], same)).effect, said).toMatchObject({ href: "/households/view?id=b" });
    }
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

describe("voice forms, going back and slips of the recogniser", () => {
  test("opens the right form from ordinary sentences", () => {
    const cases: Array<[string, string]> = [
      ["teekakaran kholo", "child"], ["bacche ka checkup", "child"], ["open immunisation", "child"], ["टीकाकरण खोलो", "child"], ["लसीकरण उघडा", "child"],
      ["navjat ka checkup karna hai", "newborn"], ["open newborn", "newborn"], ["NCD kholo", "ncd"], ["BP form kholo", "ncd"],
      ["bukhar ka form bharo", "general"],
    ];
    for (const [said, form] of cases) expect(parseGuideCommand(said), said).toEqual({ kind: "form", form, name: "" });
    expect(parseGuideCommand("Sunita ke bacche ka checkup")).toEqual({ kind: "form", form: "child", name: "sunita" });
    expect(parseGuideCommand("pregnancy checkup kholo")).toMatchObject({ kind: "start_visit", name: "" });
  });

  test("a household called Baby is still a household", () => {
    expect(parseGuideCommand("Baby Devi ka ghar kholo")).toMatchObject({ kind: "open_household", name: "baby devi" });
  });

  test("forgives a misheard screen name, and only ever opens something", () => {
    expect(parseMisheard("imunization kholo")).toMatchObject({ kind: "form", form: "child" });
    expect(parseMisheard("rejister kholo")).toMatchObject({ kind: "page", page: "registers" });
    expect(parseMisheard("sab kuch saaf karo")).toBeNull();
    expect(parseMisheard("Sunita ka ghar kholo")).toBeNull();
  });

  test("knows a screen change from dictation", () => {
    expect(isNavigation("teekakaran kholo")).toBe(true);
    expect(isNavigation("bacche ko teeka lag gaya hai")).toBe(false);
    expect(isNavigation("bukhar nahi hai")).toBe(false);
    expect(isNavigation("Sunita ka ghar kholo")).toBe(false);
  });

  test("works with what the offline model hears", () => {
    expect(parseGuideCommand("Bukhar ki visit")).toEqual({ kind: "form", form: "general", name: "" });
    expect(parseGuideCommand("Sunita ke navjat ki visit")).toEqual({ kind: "form", form: "newborn", name: "sunita" });
    expect(parseGuideCommand("Sunita ki visit").kind).not.toBe("form");
    expect(parseGuideCommand("टीकाकरण खोलो")).toEqual({ kind: "form", form: "child", name: "" });
    for (const heard of ["शेर करो", "सेब करो", "सेव करो", "जमा करो"]) expect(parseGuideCommand(heard), heard).toEqual({ kind: "save" });
    // "चेकअप" heard as "चेक हाथ": still the newborn form, not a household called हाथ
    expect(parseGuideCommand("नवजात का चेक हाथ")).toMatchObject({ kind: "form", form: "newborn" });
  });

  test("keeps the household being talked about, finds a named one, and never invents one", () => {
    expect(talk(["teekakaran kholo"], ctx({ focus: sunita }))[0].effect).toEqual({ kind: "form", form: "child", householdId: "h1" });
    expect(talk(["Kamla ke bacche ka checkup"])[0].effect).toEqual({ kind: "form", form: "child", householdId: "h2" });
    expect(talk(["नवजात का चेक हाथ"], ctx({ focus: sunita }))[0].effect).toEqual({ kind: "form", form: "newborn", householdId: null });
    expect(talk(["imunization kholo"])[0].effect).toMatchObject({ kind: "form", form: "child" });
  });

  test("goes back and still refuses government portals", () => {
    expect(parseGuideCommand("wapas jao")).toEqual({ kind: "back" });
    expect(parseGuideCommand("NCD portal par bhejo")).toEqual({ kind: "refused", why: "government" });
  });
});

describe("the morning route, referrals and offline mode", () => {
  const cases: Array<[string, object]> = [
    ["Read my schedule", { kind: "list", scope: "today", open: false }],
    ["Mera schedule batao", { kind: "list", scope: "today", open: false }],
    ["Open high risk patients", { kind: "list", scope: "priority", open: true }],
    ["Sabse pehle kahan jana hai", { kind: "list", scope: "priority", open: false }],
    ["Start Sunita's visit", { kind: "start_visit", name: "sunita" }],
    ["Start Sunita's checkup", { kind: "start_visit", name: "sunita" }],
    ["Offline mode on", { kind: "offline", on: true }],
    ["Turn off offline mode", { kind: "offline", on: false }],
    ["Gaon offline mode band karo", { kind: "offline", on: false }],
    ["ऑफलाइन मोड चालू करो", { kind: "offline", on: true }],
    ["Referral banao", { kind: "refer" }],
    ["Generate referral", { kind: "refer" }],
  ];
  test.each(cases)("%s", (said, expected) => expect(parseGuideCommand(said)).toEqual(expected));

  const due = (over: Partial<DueItem>): DueItem => ({
    key: "k", household_id: "h1", household_name: "Sunita Sharma", is_demo: false, kind: "followup", bucket: "today", ...over,
  });
  const flagged = due({
    key: "k2", household_id: "h2", household_name: "Kamla Devi", bucket: "week",
    priority: { level: "refer_now", hits: [{ id: "high_bp", level: "refer_now", evidence: "146/94" }], date: "2026-12-09", referred: false },
  });
  test("the household past a limit is read first, even if its visit was planned later", () => {
    const [r] = talk(["Read my schedule"], ctx({ items: [due({}), flagged] }));
    expect(r.say).toMatch(/Pehle yahan jayein\. Kamla Devi Sunita Sharma$/);
    expect(talk(["Open high risk patients"], ctx({ items: [flagged] }))[0].effect).toEqual({ kind: "navigate", href: "/due?tab=priority" });
    expect(talk(["Open high risk patients"])[0].say).toBe(safetyCopy("hi").noneFirst);
  });
  test("a referral is made only after yes", () => {
    const asked = talk(["Referral banao", "nahi"], ctx({ referSummary: "Abhi refer karein. BP 148/96." }));
    expect(asked[0]).toMatchObject({ pending: { kind: "confirm_refer" } });
    expect(asked[0].effect).toBeUndefined();
    expect(asked[1].effect).toBeUndefined();
    expect(last(talk(["Referral banao", "haan"], ctx({ referSummary: "BP 148/96." }))).effect).toEqual({ kind: "refer" });
  });
  test("with nothing to refer it opens the ordinary form", () => {
    expect(talk(["Referral banao"])[0].effect).toEqual({ kind: "navigate", href: "/referrals?new=1" });
  });
});
