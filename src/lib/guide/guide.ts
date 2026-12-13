/**
 * guide.ts – The Voice Guide's conversation, as a pure function: what was said + what was pending
 * + what the app knows -> what to answer and what to do. No React, no microphone, no writes.
 *
 * Safety: creating a household, saving a visit and discarding a draft happen only as the direct
 * answer "yes" to a question that named the action. Deleting and restoring never happen here.
 */

import { priorityItems, type DueItem } from "../dueList";
import type { SafetyCopy } from "../clinical/copy";
import { findHouseholdsByName, nameFits } from "../nameMatch";
import { householdHref } from "../routes";
import { detectIntent } from "../spokenIntent";
import type { HouseholdProfile } from "../types";
import type { FormId } from "../forms/schemas";
import { cleanSpokenName, exactControl, nameIn, parseGuideCommand, parseMisheard, type GuideCommand } from "./commands";
import type { GuideCopy } from "./guideCopy";

type Goal = "open" | "previous" | "visit" | "member" | `form:${FormId}`;

export type Pending =
  /** Several households fit, or one only sounds similar. */
  | { kind: "choose"; goal: Goal; households: HouseholdProfile[] }
  | { kind: "ask_household"; goal: Goal }
  | { kind: "offer_previous"; household: HouseholdProfile }
  | { kind: "confirm_visit"; household: HouseholdProfile }
  | { kind: "new_name" }
  | { kind: "new_exists"; household: HouseholdProfile }
  | { kind: "new_village"; name: string }
  | { kind: "confirm_new"; name: string; village: string }
  | { kind: "confirm_date" }
  | { kind: "confirm_save" }
  | { kind: "confirm_discard" }
  | { kind: "confirm_refer" }
  | { kind: "confirm_leave" }
  | { kind: "change" };

export type Effect =
  | { kind: "navigate"; href: string }
  /** Open the visit for this household and hand the microphone to dictation. */
  | { kind: "dictate"; householdId: string }
  /** Open a voice form and hand the microphone to it. */
  | { kind: "form"; form: FormId; householdId: string | null }
  | { kind: "back" }
  | { kind: "create_household"; name: string; village: string }
  | { kind: "save" | "refer" | "next" | "discard" | "confirm_date" | "repeat_page" | "pause" | "manual" }
  | { kind: "offline"; on: boolean }
  | { kind: "correct"; text: string };

export interface GuideReply {
  say: string;
  pending: Pending | null;
  effect?: Effect;
  /** Nothing matched. The online AI may be offered, if she allows it. */
  unknown?: true;
  /** From the online AI: shown with a warning. */
  ai?: true;
  /** Buttons: every choice can also be tapped. */
  options?: string[];
}

export interface GuideContext {
  copy: GuideCopy;
  households: HouseholdProfile[];
  items: DueItem[];
  /** The household on screen, or the last one talked about. */
  focus: HouseholdProfile | null;
  lastSaid: string;
  /** Spoken summary of the last confirmed visit and open follow-ups; null if there is none. */
  describePrevious: (h: HouseholdProfile) => string | null;
  itemLine: (item: DueItem) => string;
  /** Meaning of a glossary word ("BP kya hai"), or null. */
  meaningOf?: (text: string) => string | null;
  safety: SafetyCopy;
  /** Set while the screen asks for a referral: what was found, in words. */
  referSummary: string | null;
  formName: (form: FormId) => string;
  /** An unfinished visit kept in this tab. */
  draft: { householdId: string | null; name: string | null } | null;
  onVisitPage: boolean;
  canSave: boolean;
  /** Why saving is not possible yet; `canConfirm` if a "yes" settles it (an assumed date). */
  saveBlocked: { text: string; canConfirm: boolean } | null;
  canNext: boolean;
  canCorrect: boolean;
  canRepeat: boolean;
}

const label = (h: HouseholdProfile) => (h.village ? `${h.name} (${h.village})` : h.name);

/** Button texts. Homes that read the same get a number, so each button still means one home. */
function labels(households: HouseholdProfile[]): string[] {
  const all = households.map(label);
  return new Set(all).size === all.length ? all : all.map((l, i) => `${i + 1}. ${l}`);
}

const ORDINALS = [
  "1 first one pehla pehli pahla pahli ek पहला पहली पहले एक पहिला पहिली पहिले ಮೊದಲ ಮೊದಲನೆಯ ಮೊದಲನೇ ಮೊದಲನೆಯದು ಒಂದು",
  "2 second two doosra doosri dusra dusri do दूसरा दूसरी दूसरे दो दुसरा दुसरी दुसरे दोन ಎರಡನೆಯ ಎರಡನೇ ಎರಡನೆಯದು ಎರಡು",
  "3 third three teesra teesri tisra tisri teen तीसरा तीसरी तीसरे तीन तिसरा तिसरी तिसरे ಮೂರನೆಯ ಮೂರನೇ ಮೂರನೆಯದು ಮೂರು",
  "4 fourth four chautha chauthi chaar char चौथा चौथी चौथे चार चौथं ನಾಲ್ಕನೆಯ ನಾಲ್ಕನೇ ನಾಲ್ಕನೆಯದು ನಾಲ್ಕು",
  "5 fifth five paanchva paanchvi panchva panch paanch पाँचवाँ पांचवां पाँचवीं पाँच पांच पाचवा पाचवी पाच ಐದನೆಯ ಐದನೇ ಐದನೆಯದು ಐದು",
].map((line) => new Set(line.split(" ").map((w) => w.normalize("NFC"))));
const ORDINAL_FILLER = new Set("the number no one wala wali waala waali ghar house नंबर वाला वाली घर नंबरचे ಮನೆ".split(" ").map((w) => w.normalize("NFC")));

/** "Doosra wala" -> 1. Only when nothing else was said. */
function ordinalOf(text: string): number {
  const words = text.normalize("NFC").toLowerCase().split(/[\s,.।!?]+/).filter(Boolean);
  // "first one": the filler goes unless it is all that was said ("one").
  const rest = words.filter((w) => !ORDINAL_FILLER.has(w));
  const said = rest.length > 0 ? rest : words;
  return said.length === 1 ? ORDINALS.findIndex((o) => o.has(said[0])) : -1;
}

/** The guide must never take its own voice for an answer. */
export function isEcho(heard: string, lastSaid: string): boolean {
  const norm = (s: string) => s.normalize("NFC").toLowerCase().split(/[\s,।.!?:;()"'’–—-]+/).filter(Boolean).join(" ");
  const h = norm(heard);
  return h.split(" ").length >= 4 && norm(lastSaid).includes(h);
}

export function respond(utterance: string, pending: Pending | null, ctx: GuideContext): GuideReply {
  const c = ctx.copy;
  const control = exactControl(utterance);

  // These always work, whatever question is open.
  if (control?.kind === "repeat") {
    if (!ctx.lastSaid && ctx.canRepeat) return { say: "", pending, effect: { kind: "repeat_page" } };
    return { say: ctx.lastSaid || c.help, pending, options: optionsFor(pending, c) };
  }
  if (control?.kind === "pause") return { say: "", pending, effect: { kind: "pause" } };
  if (control?.kind === "manual") return { say: "", pending, effect: { kind: "manual" } };
  if (control?.kind === "cancel" && pending) return { say: c.cancelled, pending: null };

  if (pending) {
    const answer = answerPending(utterance, control, pending, ctx);
    if (answer) return answer;
  }
  // "Visit shuru karo" right after talking about Sunita means Sunita's visit.
  const talkedAbout = pending && "household" in pending ? pending.household.id : null;
  const focus = ctx.households.find((h) => h.id === talkedAbout) ?? ctx.focus;
  const command = parseGuideCommand(utterance);
  const misheard = command.kind === "unknown" ? parseMisheard(utterance) : null;
  return run(misheard ?? command, { ...ctx, focus }, utterance);
}

function ask(say: string, pending: Pending, c: GuideCopy): GuideReply {
  return { say, pending, options: optionsFor(pending, c) };
}

function optionsFor(pending: Pending | null, c: GuideCopy): string[] | undefined {
  if (!pending) return undefined;
  if (pending.kind === "choose" && pending.households.length > 1) return labels(pending.households);
  if (pending.kind === "ask_household" || pending.kind === "new_name" || pending.kind === "new_village") return undefined;
  return pending.kind === "change" ? undefined : [c.yes, c.no];
}

/** null = not an answer to this question; read it as a new command instead. */
function answerPending(
  text: string,
  control: GuideCommand | null,
  p: Pending,
  ctx: GuideContext
): GuideReply | null {
  const c = ctx.copy;
  const intent = detectIntent(text);

  if (p.kind === "new_name") {
    if (control || parseGuideCommand(text).kind !== "unknown") return null;
    const name = cleanSpokenName(text);
    if (!name || intent) return ask(c.newName, p, c);
    const { households, exact } = findHouseholdsByName(name, ctx.households);
    const same = exact && households.find((h) => nameFits(h.name, name));
    if (same) return ask(c.newExists(label(same)), { kind: "new_exists", household: { ...same, name } }, c);
    return ask(c.newVillage(name), { kind: "new_village", name }, c);
  }
  if (p.kind === "new_village") {
    if (control) return null;
    const skipped = intent !== null; // "chhod do", "nahi", "pata nahi"
    const village = skipped ? "" : cleanSpokenName(text);
    return ask(c.newConfirm(p.name, village), { kind: "confirm_new", name: p.name, village }, c);
  }
  if (p.kind === "change") {
    if (control) return null;
    return { say: "", pending: null, effect: { kind: "correct", text } };
  }
  if (p.kind === "choose" || p.kind === "ask_household") {
    if (p.kind === "choose" && p.households.length === 1) {
      if (intent === "yes") return reach(p.households[0], p.goal, ctx);
      if (intent === "no") return ask(c.whichHousehold, { kind: "ask_household", goal: p.goal }, c);
    }
    if (p.kind === "choose" && p.households.length > 1) {
      const tapped = labels(p.households).indexOf(text.trim());
      const chosen = p.households[tapped >= 0 ? tapped : ordinalOf(text)];
      if (chosen) return reach(chosen, p.goal, ctx);
    }
    const command = parseGuideCommand(text);
    const name = "name" in command && command.name ? command.name : nameIn(text) || text;
    if (command.kind !== "unknown" && !("name" in command && command.name)) return null;
    if (p.kind === "choose") {
      const picked = p.households.filter(
        (h) => nameFits(name, `${h.name} ${h.village ?? ""}`)
      );
      // "Sunita" with both "Sunita" and "Sunita Sharma" on the list: the one saved as just that.
      const whole = picked.filter((h) => nameFits(h.name, name));
      if (picked.length > 1 && whole.length === 1) return reach(whole[0], p.goal, ctx);
      if (picked.length === 1) return reach(picked[0], p.goal, ctx);
      if (picked.length > 1) return ask(c.whichNumber(picked.map(label)), { ...p, households: picked }, c);
    }
    const goal = command.kind === "start_visit" ? "visit" : command.kind === "previous_visit" ? "previous" : p.goal;
    return find(name, goal, ctx);
  }

  // Yes / no questions
  if (intent === "yes") {
    switch (p.kind) {
      case "offer_previous":
        return describe(p.household, ctx);
      case "confirm_visit":
        return { say: c.beginSpeaking, pending: null, effect: { kind: "dictate", householdId: p.household.id } };
      case "new_exists": {
        const existing = ctx.households.find((h) => h.id === p.household.id);
        return existing ? reach(existing, "open", ctx) : { say: c.notFound(p.household.name), pending: null };
      }
      case "confirm_new":
        return { say: "", pending: null, effect: { kind: "create_household", name: p.name, village: p.village } };
      case "confirm_date":
        return { say: "", pending: null, effect: { kind: "confirm_date" } };
      case "confirm_save":
        return { say: c.saving, pending: null, effect: { kind: "save" } };
      case "confirm_refer":
        return { say: "", pending: null, effect: { kind: "refer" } };
      case "confirm_discard":
        return { say: c.discarded, pending: null, effect: { kind: "discard" } };
      case "confirm_leave":
        return { say: c.opening(c.pages.dashboard), pending: null, effect: { kind: "navigate", href: "/dashboard" } };
    }
  }
  if (intent === "no") {
    if (p.kind === "new_exists") return ask(c.newVillage(p.household.name), { kind: "new_village", name: p.household.name }, c);
    if (p.kind === "offer_previous") return startVisit(p.household, ctx, true);
    if ((p.kind === "confirm_save" || p.kind === "confirm_date") && ctx.canCorrect) return ask(c.changeAsk, { kind: "change" }, c);
    return { say: c.cancelled, pending: null };
  }
  // Neither: a clear new command replaces the question, anything else is asked again. Never acts.
  if (parseGuideCommand(text).kind !== "unknown") return null;
  return { say: c.yesNoAgain, pending: p, options: optionsFor(p, c) };
}

function run(command: GuideCommand, ctx: GuideContext, utterance = ""): GuideReply {
  const c = ctx.copy;
  switch (command.kind) {
    case "new_household":
      return ask(c.newName, { kind: "new_name" }, c);
    case "new_member":
      if (command.name) return find(command.name, "member", ctx);
      return ctx.focus ? reach(ctx.focus, "member", ctx) : ask(c.whichHousehold, { kind: "ask_household", goal: "member" }, c);
    case "open_household": {
      const found = find(command.name, "open", ctx);
      // No such household: perhaps it was a screen, misheard ("imunizasion kholo").
      const misheard = found.pending ? null : parseMisheard(utterance);
      return misheard ? run(misheard, ctx) : found;
    }
    case "form":
      if (command.name) {
        const found = find(command.name, `form:${command.form}`, ctx);
        // No such household: more likely a misheard word. The form itself asks for the household.
        return found.pending || found.effect ? found : openForm(command.form, null, ctx);
      }
      return openForm(command.form, ctx.focus, ctx);
    case "refer":
      return ctx.referSummary
        ? ask(`${ctx.referSummary} ${ctx.safety.makeSlip}?`, { kind: "confirm_refer" }, c)
        : run({ kind: "page", page: "referrals", query: "new=1" }, ctx);
    case "offline":
      return {
        say: command.on ? `${ctx.safety.villageOn}. ${ctx.safety.villageHint}` : ctx.safety.villageIsOff,
        pending: null,
        effect: { kind: "offline", on: command.on },
      };
    case "back":
      return { say: c.goingBack, pending: null, effect: { kind: "back" } };
    case "previous_visit":
      if (command.name) return find(command.name, "previous", ctx);
      return ctx.focus ? describe(ctx.focus, ctx) : ask(c.whichHousehold, { kind: "ask_household", goal: "previous" }, c);
    case "start_visit":
      if (command.name) return find(command.name, "visit", ctx);
      return ctx.focus ? startVisit(ctx.focus, ctx) : ask(c.whichHousehold, { kind: "ask_household", goal: "visit" }, c);
    case "list":
      return list(command.scope, command.open, ctx);
    case "page":
      return {
        say: c.opening(c.pages[command.page]),
        pending: null,
        effect: {
          kind: "navigate",
          href: command.query ? `/${command.page}?${command.query}` : `/${command.page}`,
        },
      };
    case "save":
      if (ctx.canSave) return ask(c.saveAsk, { kind: "confirm_save" }, c);
      if (ctx.saveBlocked) {
        return ctx.saveBlocked.canConfirm
          ? ask(ctx.saveBlocked.text, { kind: "confirm_date" }, c)
          : { say: ctx.saveBlocked.text, pending: null };
      }
      if (ctx.canNext) return { say: c.reviewFirst, pending: null, effect: { kind: "next" } };
      return { say: c.saveNothing, pending: null };
    case "next":
      if (ctx.canNext) return { say: "", pending: null, effect: { kind: "next" } };
      return ctx.canSave || ctx.saveBlocked ? run({ kind: "save" }, ctx) : { say: c.help, pending: null };
    case "cancel":
      return ctx.onVisitPage && ctx.draft
        ? ask(c.discardAsk, { kind: "confirm_discard" }, c)
        : { say: c.cancelled, pending: null };
    case "end_visit":
      if (!ctx.onVisitPage) return { say: c.noVisitOpen, pending: null };
      return ctx.draft
        ? ask(c.endVisit, { kind: "confirm_leave" }, c)
        : { say: c.opening(c.pages.dashboard), pending: null, effect: { kind: "navigate", href: "/dashboard" } };
    case "change":
      return ctx.canCorrect ? ask(c.changeAsk, { kind: "change" }, c) : { say: c.changeNowhere, pending: null };
    case "refused":
      return { say: command.why === "government" ? c.noGovernment : c.noDestructive, pending: null };
    case "help":
      return { say: c.help, pending: null };
    default: {
      const means = ctx.meaningOf?.(utterance);
      return means ? { say: means, pending: null } : { say: c.notUnderstood, pending: null, unknown: true };
    }
  }
}

function find(name: string, goal: Goal, ctx: GuideContext): GuideReply {
  const c = ctx.copy;
  const { households, exact } = findHouseholdsByName(name, ctx.households);
  if (households.length === 0) return { say: c.notFound(name), pending: null };
  if (households.length === 1 && exact) return reach(households[0], goal, ctx);
  const some = households.slice(0, 5);
  const question = some.length === 1 ? c.didYouMean(label(some[0])) : c.which(some.map(label));
  return ask(question, { kind: "choose", goal, households: some }, c);
}

function reach(h: HouseholdProfile, goal: Goal, ctx: GuideContext): GuideReply {
  if (goal === "visit") return startVisit(h, ctx);
  if (goal === "previous") return describe(h, ctx);
  if (goal === "member") {
    const c = ctx.copy;
    return { say: c.opening(`${h.name}, ${c.pages.member}`), pending: null, effect: { kind: "navigate", href: `${householdHref(h.id)}&add=member` } };
  }
  if (goal !== "open") return openForm(goal.slice("form:".length) as FormId, h, ctx);
  const effect: Effect = { kind: "navigate", href: householdHref(h.id) };
  return ctx.describePrevious(h)
    ? { ...ask(ctx.copy.found(h.name), { kind: "offer_previous", household: h }, ctx.copy), effect }
    : { ...ask(ctx.copy.foundNoVisit(h.name), { kind: "confirm_visit", household: h }, ctx.copy), effect };
}

function openForm(form: FormId, h: HouseholdProfile | null, ctx: GuideContext): GuideReply {
  const c = ctx.copy;
  return {
    say: `${ctx.formName(form)}${h ? `, ${h.name}` : ""}. ${c.beginSpeaking}`,
    pending: null,
    effect: { kind: "form", form, householdId: h?.id ?? null },
  };
}

function describe(h: HouseholdProfile, ctx: GuideContext): GuideReply {
  const c = ctx.copy;
  const said = ctx.describePrevious(h) ?? c.noPrevious(h.name);
  return ask(`${said} ${c.startAsk}`, { kind: "confirm_visit", household: h }, c);
}

function startVisit(h: HouseholdProfile, ctx: GuideContext, askFirst = false): GuideReply {
  const c = ctx.copy;
  const other = ctx.draft && ctx.draft.householdId !== h.id ? ctx.draft : null;
  if (other) {
    const question = other.name ? c.otherDraft(other.name) : c.otherDraftUnnamed;
    return ask(question, { kind: "confirm_visit", household: h }, c);
  }
  if (askFirst) return ask(c.startAsk, { kind: "confirm_visit", household: h }, c);
  return { say: c.beginSpeaking, pending: null, effect: { kind: "dictate", householdId: h.id } };
}

function list(scope: "today" | "overdue" | "week" | "priority", open: boolean, ctx: GuideContext): GuideReply {
  const c = ctx.copy;
  const first = priorityItems(ctx.items);
  if (scope === "priority") {
    return {
      say: first.length ? [`${ctx.safety.first}.`, ...first.slice(0, 5).map(ctx.itemLine)].join(" ") : ctx.safety.noneFirst,
      pending: null,
      effect: open ? { kind: "navigate", href: "/due?tab=priority" } : undefined,
    };
  }
  const inBucket = (...b: string[]) => ctx.items.filter((i) => b.includes(i.bucket));
  const items = scope === "today" ? inBucket("today") : scope === "overdue" ? inBucket("overdue") : inBucket("today", "week");
  const head =
    scope === "today"
      ? c.today(items.length, inBucket("overdue").length)
      : scope === "overdue"
      ? c.overdue(items.length)
      : c.week(items.length);
  // Today starts with the households past a referral limit, whatever day their visit was planned.
  const lead = scope === "today" ? first.slice(0, 3) : [];
  const rest = items.filter((i) => !lead.some((l) => l.household_id === i.household_id));
  return {
    say: [head, ...(lead.length ? [`${ctx.safety.first}.`, ...lead.map(ctx.itemLine)] : []), ...rest.slice(0, 5 - lead.length).map(ctx.itemLine)].join(" "),
    pending: null,
    effect: open ? { kind: "navigate", href: "/due" } : undefined,
  };
}

/** After the household really exists on the device. */
export function afterCreated(h: HouseholdProfile, c: GuideCopy): GuideReply {
  return {
    ...ask(c.newCreated(h.name), { kind: "confirm_visit", household: h }, c),
    effect: { kind: "navigate", href: householdHref(h.id) },
  };
}
