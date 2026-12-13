/**
 * dialogue.ts – Pure dialogue state machine for ASHA Voice Register.
 *
 * Asks one short question at a time about missing fields, handles
 * "not recorded" confirmations, bulk-offer after 2 questions, typo checks,
 * cross-field extraction, and gibberish retries without blocking.
 */

import { implausible, slipSuggestion } from "./plausible";
import type { FieldKey, VisitDraft } from "./types";
import type { AppLang } from "./lang";
import { extractDraft, findMentions } from "./extract";
import { parseHindiNumber, parseHindiOrdinal } from "./hindiNumbers";
import { addDaysISO, formatDisplayDate, todayISO } from "./dates";
import { detectIntent, saysNotRecorded } from "./spokenIntent";
import { parseSpokenDate, type SpokenDate } from "./spokenDate";
import { addMonthsClamped } from "./live/grounder";
import { hindiCopy, hindiText } from "./hindiCopy";

/** "confirm_date": a spoken next-visit date was read back and waits for yes or no. */
export type PendingKind = "confirm_not_recorded" | "confirm_typo" | "bulk_offer" | "confirm_date";

export interface QuickReplyChip {
  label: string;
  value: string;
}

export interface ChatMessage {
  id: string;
  sender: "assistant" | "user";
  text: string;
  chips?: QuickReplyChip[];
}

export interface DialogueState {
  draft: VisitDraft;
  asked: FieldKey[];
  pending?: {
    field: FieldKey;
    kind: PendingKind;
  };
  currentField?: FieldKey;
  retryCount: number;
  bulkOffered: boolean;
  done: boolean;
}

export const QUESTION_ORDER: FieldKey[] = [
  "woman_name",
  "pregnancy_month",
  "weight_kg",
  "iron_given",
  "hemoglobin",
  "next_visit",
];

/** Kannada has no dialogue of its own yet and uses the English one, not Hinglish. */
function byLang<T>(map: Partial<Record<AppLang, T>> & Record<"hi" | "en" | "mr", T>, lang: AppLang): T {
  return lang === "hi" ? hindiCopy(map.hi) : lang === "kn" ? map.kn ?? map.en : map[lang] ?? map.hi;
}
/** Only the label is shown in Hindi letters; the value is what the engine reads. */
const inScript = (chips: QuickReplyChip[] | undefined, lang: AppLang) =>
  lang === "hi" ? chips?.map((c) => ({ ...c, label: hindiText(c.label) })) : chips;

const QUESTIONS_BY_LANG: Partial<Record<AppLang, Record<FieldKey, string>>> & Record<"hi" | "en" | "mr", Record<FieldKey, string>> = {
  hi: {
    woman_name: "Kis ka record bana rahi hoon? Naam bataiye.",
    pregnancy_month: "Kaun sa mahina chal raha hai?",
    weight_kg: "Wajan kitna hai?",
    iron_given: "Iron ki goli di hain?",
    hemoglobin: "Hemoglobin ki reading mili?",
    next_visit: "Agli visit kab karni hai?",
    blood_pressure: "Blood pressure kitna hai?",
    visit_date: "Mulaakat ki taareekh kya hai?",
  },
  en: {
    woman_name: "Whose visit record is this? Please tell me her name.",
    pregnancy_month: "Which month of pregnancy is she in?",
    weight_kg: "What is her weight (in kg)?",
    iron_given: "Were iron tablets given?",
    hemoglobin: "Was hemoglobin tested? What was the reading?",
    next_visit: "When is the next visit?",
    blood_pressure: "What is the blood pressure?",
    visit_date: "What is the visit date?",
  },
  mr: {
    woman_name: "कोणाची नोंद बनवायची आहे? नाव सांगा.",
    pregnancy_month: "गर्भाचा कितवा महिना चालू आहे?",
    weight_kg: "वजन किती आहे (kg)?",
    iron_given: "लोहाच्या गोळ्या दिल्या का?",
    hemoglobin: "हिमोग्लोबिनची तपासणी झाली का? वाचन सांगा.",
    next_visit: "पुढील भेट कधी करायची आहे?",
    blood_pressure: "रक्तदाब (BP) किती आहे?",
    visit_date: "भेटीची तारीख काय आहे?",
  },
};

function getQuestion(lang: AppLang, field: FieldKey): string {
  return byLang(QUESTIONS_BY_LANG, lang)[field];
}

const DONE_MSG_BY_LANG: Partial<Record<AppLang, string>> & Record<"hi" | "en" | "mr", string> = {
  hi: "Sab jaankari mil gayi. Ab ek baar check kar lijiye.",
  en: "All details captured. Please review and confirm.",
  mr: "सर्व माहिती मिळाली आहे. कृपया एकदा तपासून पहा.",
};

const BULK_MSG_BY_LANG: Partial<Record<AppLang, string>> & Record<"hi" | "en" | "mr", string> = {
  hi: "Baaki bachi jaankari ko 'not recorded' kar dein?",
  en: "Mark the remaining fields as 'not recorded'?",
  mr: "उरलेली माहिती 'नोंद नाही' (not recorded) म्हणून ठेवायची का?",
};

const SHORT_NAMES_BY_LANG: Partial<Record<AppLang, Record<FieldKey, string>>> & Record<"hi" | "en" | "mr", Record<FieldKey, string>> = {
  hi: {
    woman_name: "Naam",
    pregnancy_month: "Mahina",
    weight_kg: "Wajan",
    iron_given: "Iron ki goli",
    hemoglobin: "Hemoglobin",
    next_visit: "Agli visit",
    blood_pressure: "Blood pressure",
    visit_date: "Visit date",
  },
  en: {
    woman_name: "Name",
    pregnancy_month: "Month",
    weight_kg: "Weight",
    iron_given: "Iron tablets",
    hemoglobin: "Hemoglobin",
    next_visit: "Next visit",
    blood_pressure: "Blood pressure",
    visit_date: "Visit date",
  },
  mr: {
    woman_name: "नाव",
    pregnancy_month: "महिना",
    weight_kg: "वजन",
    iron_given: "लोहाच्या गोळ्या",
    hemoglobin: "हिमोग्लोबिन",
    next_visit: "पुढील भेट",
    blood_pressure: "रक्तदाब",
    visit_date: "भेटीची तारीख",
  },
};

interface DialogueText {
  yesNoOnly: string;
  markNotRecorded: (field: string) => string;
  isThisRight: (field: string, value: string) => string;
  orThis: (value: string) => string;
  nameRequired: string;
  notUnderstood: (question: string) => string;
  chooseBelow: (question: string) => string;
  sayNumber: string;
  confirmDate: (date: string) => string;
  vagueDate: (phrase: string) => string;
  severalDates: (dates: string) => string;
  notFuture: (date: string) => string;
  inOneMonth: (date: string) => string;
  notRecorded: string;
  weekdays: string[];
  correctionNotFound: string;
  corrected: (parts: string) => string;
}

const TEXT: Partial<Record<AppLang, DialogueText>> & Record<"hi" | "en" | "mr", DialogueText> = {
  hi: {
    yesNoOnly: "Kripaya Haan ya Nahi bolein.",
    markNotRecorded: (f) => `${f} ko 'not recorded' likh doon?`,
    isThisRight: (f, v) => `${f} ${v} — Ye sahi hai?`,
    orThis: (v) => `Ya ${v}?`,
    nameRequired: "Naam zaroori hai, 'not recorded' nahi ho sakta. Naam bataiye.",
    notUnderstood: (q) => `Samajh nahi aaya. ${q}`,
    chooseBelow: (q) => `Neeche diye gaye options me se chunein ya dobara likhein: ${q}`,
    sayNumber: "Number kitna hai? Sirf number bolein.",
    confirmDate: (d) => `Agli visit ${d}. Sahi hai?`,
    vagueDate: (p) => `"${p}" se pakka din samajh nahi aaya. Kaunsi taareekh?`,
    severalDates: (d) => `Do taareekh sunai di: ${d}. Kaunsi rakhein?`,
    notFuture: (d) => `${d} aage ki taareekh nahi hai. Agli visit kab karni hai?`,
    inOneMonth: (d) => `1 mahine baad (${d})`,
    notRecorded: "Not recorded",
    weekdays: ["Ravivar", "Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar"],
    correctionNotFound: "Samajh nahi aaya. Kaun sa badalna hai?",
    corrected: (p) => `${p} kar diya. Baaki same hai.`,
  },
  en: {
    yesNoOnly: "Please say yes or no.",
    markNotRecorded: (f) => `Mark ${f.toLowerCase()} as 'not recorded'?`,
    isThisRight: (f, v) => `${f} ${v} — is this right?`,
    orThis: (v) => `Did you mean ${v}?`,
    nameRequired: "The name is required and cannot be 'not recorded'. Please say her name.",
    notUnderstood: (q) => `Sorry, I did not understand. ${q}`,
    chooseBelow: (q) => `Choose one of the options below or type it: ${q}`,
    sayNumber: "What is the number? Say only the number.",
    confirmDate: (d) => `Next visit ${d}. Is that right?`,
    vagueDate: (p) => `"${p}" does not give an exact day. Which date?`,
    severalDates: (d) => `I heard two dates: ${d}. Which one?`,
    notFuture: (d) => `${d} is not in the future. When is the next visit?`,
    inOneMonth: (d) => `In 1 month (${d})`,
    notRecorded: "Not recorded",
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    correctionNotFound: "Sorry, I did not understand. Which field should change?",
    corrected: (p) => `Updated: ${p}. Everything else is unchanged.`,
  },
  mr: {
    yesNoOnly: "कृपया हो किंवा नाही म्हणा.",
    markNotRecorded: (f) => `${f} 'नोंद नाही' म्हणून ठेवू का?`,
    isThisRight: (f, v) => `${f} ${v} — हे बरोबर आहे का?`,
    orThis: (v) => `की ${v}?`,
    nameRequired: "नाव आवश्यक आहे, ते 'नोंद नाही' ठेवता येत नाही. नाव सांगा.",
    notUnderstood: (q) => `समजले नाही. ${q}`,
    chooseBelow: (q) => `खालील पर्याय निवडा किंवा लिहा: ${q}`,
    sayNumber: "आकडा किती आहे? फक्त आकडा सांगा.",
    confirmDate: (d) => `पुढील भेट ${d}. बरोबर आहे का?`,
    vagueDate: (p) => `"${p}" वरून नेमका दिवस कळला नाही. कोणती तारीख?`,
    severalDates: (d) => `दोन तारखा ऐकल्या: ${d}. कोणती ठेवायची?`,
    notFuture: (d) => `${d} ही पुढची तारीख नाही. पुढील भेट कधी करायची आहे?`,
    inOneMonth: (d) => `1 महिन्यानंतर (${d})`,
    notRecorded: "नोंद नाही",
    weekdays: ["रविवार", "सोमवार", "मंगळवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
    correctionNotFound: "समजले नाही. काय बदलायचे आहे?",
    corrected: (p) => `बदलले: ${p}. बाकी तसेच आहे.`,
  },
};

function copyFor(lang: AppLang): DialogueText {
  return byLang(TEXT, lang);
}

function shortName(lang: AppLang, field: FieldKey): string {
  return byLang(SHORT_NAMES_BY_LANG, lang)[field];
}

/** "14 Dec 2026, Somvar": the weekday makes a wrong date easy to hear. */
export function dateWithWeekday(iso: string, lang: AppLang): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${formatDisplayDate(iso)}, ${copyFor(lang).weekdays[new Date(y, m - 1, d).getDay()]}`;
}

const CHIPS_FOR_FIELD: Partial<Record<FieldKey, QuickReplyChip[]>> = {
  pregnancy_month: [
    { label: "5va mahina", value: "5va mahina" },
    { label: "7va mahina", value: "7va mahina" },
    { label: "9va mahina", value: "9va mahina" },
    { label: "Not recorded", value: "not recorded" },
  ],
  weight_kg: [{ label: "Not recorded", value: "not recorded" }],
  iron_given: [
    { label: "Haan", value: "Haan" },
    { label: "Nahi", value: "Nahi" },
    { label: "Not recorded", value: "not recorded" },
  ],
  hemoglobin: [
    { label: "Check nahi hua", value: "Check nahi hua" },
    { label: "Not recorded", value: "not recorded" },
  ],
  next_visit: [
    { label: "Agle hafte", value: "Agle hafte" },
    { label: "Kal", value: "Kal" },
    { label: "Not recorded", value: "not recorded" },
  ],
};

function getChipsForField(lang: AppLang, field: FieldKey): QuickReplyChip[] | undefined {
  if (lang === "en" || lang === "kn") {
    const enMap: Partial<Record<FieldKey, QuickReplyChip[]>> = {
      pregnancy_month: [
        { label: "5th month", value: "5va mahina" },
        { label: "7th month", value: "7va mahina" },
        { label: "9th month", value: "9va mahina" },
        { label: "Not recorded", value: "not recorded" },
      ],
      weight_kg: [{ label: "Not recorded", value: "not recorded" }],
      iron_given: [
        { label: "Yes", value: "Haan" },
        { label: "No", value: "Nahi" },
        { label: "Not recorded", value: "not recorded" },
      ],
      hemoglobin: [
        { label: "Not checked", value: "Check nahi hua" },
        { label: "Not recorded", value: "not recorded" },
      ],
      next_visit: [
        { label: "Next week", value: "Agle hafte" },
        { label: "Tomorrow", value: "Kal" },
        { label: "Not recorded", value: "not recorded" },
      ],
    };
    return enMap[field];
  }
  if (lang === "mr") {
    const mrMap: Partial<Record<FieldKey, QuickReplyChip[]>> = {
      pregnancy_month: [
        { label: "५वा महिना", value: "5va mahina" },
        { label: "७वा महिना", value: "7va mahina" },
        { label: "९वा महिना", value: "9va mahina" },
        { label: "नोंद नाही", value: "not recorded" },
      ],
      weight_kg: [{ label: "नोंद नाही", value: "not recorded" }],
      iron_given: [
        { label: "होय", value: "Haan" },
        { label: "नाही", value: "Nahi" },
        { label: "नोंद नाही", value: "not recorded" },
      ],
      hemoglobin: [
        { label: "तपासणी नाही", value: "Check nahi hua" },
        { label: "नोंद नाही", value: "not recorded" },
      ],
      next_visit: [
        { label: "पुढच्या आठवड्यात", value: "Agle hafte" },
        { label: "उद्या", value: "Kal" },
        { label: "नोंद नाही", value: "not recorded" },
      ],
    };
    return mrMap[field];
  }
  return inScript(CHIPS_FOR_FIELD[field], lang);
}

const YES_NO_CHIPS: QuickReplyChip[] = [
  { label: "Haan", value: "Haan" },
  { label: "Nahi", value: "Nahi" },
];

function getYesNoChips(lang: AppLang): QuickReplyChip[] {
  if (lang === "en" || lang === "kn") return [{ label: "Yes", value: "Haan" }, { label: "No", value: "Nahi" }];
  if (lang === "mr") return [{ label: "होय", value: "Haan" }, { label: "नाही", value: "Nahi" }];
  return inScript(YES_NO_CHIPS, lang)!;
}

const BULK_OFFER_CHIPS: QuickReplyChip[] = [
  { label: "Haan", value: "Haan" },
  { label: "Nahi, ek ek poochho", value: "Nahi, ek ek poochho" },
];

function getBulkOfferChips(lang: AppLang): QuickReplyChip[] {
  if (lang === "en" || lang === "kn") return [{ label: "Yes", value: "Haan" }, { label: "No, ask one by one", value: "Nahi, ek ek poochho" }];
  if (lang === "mr") return [{ label: "होय", value: "Haan" }, { label: "नाही, एक एक विचारा", value: "Nahi, ek ek poochho" }];
  return inScript(BULK_OFFER_CHIPS, lang)!;
}

// The prefix keeps ids unique when a restored visit adds to messages from before a reload.
const MSG_PREFIX = Math.random().toString(36).slice(2, 7);
let msgCounter = 0;
function makeMsg(
  sender: "assistant" | "user",
  text: string,
  chips?: QuickReplyChip[]
): ChatMessage {
  msgCounter += 1;
  return { id: `msg-${MSG_PREFIX}-${msgCounter}`, sender, text, chips };
}

function isYes(utterance: string): boolean {
  return detectIntent(utterance) === "yes";
}

function isNo(utterance: string): boolean {
  return detectIntent(utterance) === "no";
}

/** The one number in an answer. "54 nahi, 56" gives 56; two numbers without a correction give null. */
function soleNumber(utterance: string): number | null {
  const cleaned = utterance.trim().replace(/[।.,!?]+$/g, "");
  const direct = parseHindiNumber(cleaned);
  if (direct !== null) return direct;
  const numbers = findMentions(cleaned).filter((m) => m.kind === "bare_number");
  if (numbers.length === 0) return null;
  const last = numbers[numbers.length - 1];
  if (numbers.length > 1) {
    const between = cleaned.slice(numbers[numbers.length - 2].end, last.start);
    if (!/(?:nahi|nahin|matlab|sorry|\bno\b|\bnot\b|नहीं|मतलब|सॉरी|नाही)/i.test(between)) return null;
  }
  return Number(last.value);
}

function cloneDraft(draft: VisitDraft): VisitDraft {
  return {
    ...draft,
    values: { ...draft.values },
    meta: { ...draft.meta },
  };
}

function findNextNeedsCheck(draft: VisitDraft): FieldKey | undefined {
  return [...QUESTION_ORDER, "blood_pressure" as const].find((f) => draft.meta[f]?.status === "needs_check");
}

function findMissingFields(draft: VisitDraft): FieldKey[] {
  return QUESTION_ORDER.filter((f) => draft.meta[f]?.status === "missing");
}

function finishState(state: DialogueState): {
  state: DialogueState;
  messages: ChatMessage[];
} {
  const lang = state.draft.lang;
  return {
    state: {
      ...state,
      pending: undefined,
      currentField: undefined,
      done: true,
    },
    messages: [
      makeMsg("assistant", byLang(DONE_MSG_BY_LANG, lang)),
    ],
  };
}

/** "Hemoglobin 45 – is this right?", with 4.5 offered when a decimal point was probably lost. */
function typoQuestion(lang: AppLang, field: FieldKey, value: unknown): { text: string; chips: QuickReplyChip[] } {
  const guess = slipSuggestion(field, value);
  return {
    text: copyFor(lang).isThisRight(shortName(lang, field), String(value)) + (guess === null ? "" : ` ${copyFor(lang).orThis(String(guess))}`),
    chips: [...(guess === null ? [] : [{ label: String(guess), value: String(guess) }]), ...getYesNoChips(lang)],
  };
}

function advanceToNextQuestion(state: DialogueState): {
  state: DialogueState;
  messages: ChatMessage[];
} {
  const lang = state.draft.lang;
  // 1. Check any pending typo-check field first
  const typoField = findNextNeedsCheck(state.draft);
  if (typoField) {
    const typo = typoQuestion(lang, typoField, state.draft.values[typoField]);
    return {
      state: {
        ...state,
        pending: { field: typoField, kind: "confirm_typo" },
        currentField: typoField,
        retryCount: 0,
      },
      messages: [makeMsg("assistant", typo.text, typo.chips)],
    };
  }

  // 2. Find missing fields
  const missing = findMissingFields(state.draft);
  if (missing.length === 0) {
    return finishState(state);
  }

  const nextField = missing[0];

  // 3. Bulk offer: if 2+ questions asked, not yet offered, and more non-name fields remain
  const nonNameMissing = missing.filter((f) => f !== "woman_name");
  if (
    state.asked.length >= 2 &&
    !state.bulkOffered &&
    nextField !== "woman_name" &&
    nonNameMissing.length > 0
  ) {
    return {
      state: {
        ...state,
        pending: { field: nextField, kind: "bulk_offer" },
        bulkOffered: true,
        retryCount: 0,
      },
      messages: [
        makeMsg(
          "assistant",
          byLang(BULK_MSG_BY_LANG, lang),
          getBulkOfferChips(lang)
        ),
      ],
    };
  }

  // 4. Ask the next missing field
  const asked = state.asked.includes(nextField)
    ? state.asked
    : [...state.asked, nextField];

  return {
    state: {
      ...state,
      asked,
      pending: undefined,
      currentField: nextField,
      retryCount: 0,
    },
    messages: [
      makeMsg(
        "assistant",
        getQuestion(lang, nextField),
        getChipsForField(lang, nextField)
      ),
    ],
  };
}

/** Start the dialogue from an extracted VisitDraft. */
export function start(draft: VisitDraft): {
  state: DialogueState;
  messages: ChatMessage[];
} {
  const initialState: DialogueState = {
    draft: cloneDraft(draft),
    asked: [],
    retryCount: 0,
    bulkOffered: false,
    done: false,
  };
  return advanceToNextQuestion(initialState);
}

/** Try to parse a direct answer specifically for `field`. */
function parseDirectFieldAnswer(
  field: FieldKey,
  utterance: string,
  draft: VisitDraft
): { matched: boolean; needsTypoCheck?: boolean } {
  const trimmed = utterance.trim();
  const now = new Date();

  switch (field) {
    case "woman_name": {
      if (detectIntent(trimmed) !== null) return { matched: false };
      // Try extractor first ("Sunita ke ghar" / "naam Sunita")
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.woman_name) {
        draft.values.woman_name = ext.values.woman_name;
        draft.meta.woman_name = {
          status: "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true };
      }
      // Accept a short 1–3 word name directly if it has letters and isn't a number/gibberish
      const cleaned = trimmed
        .replace(/[।.,!?]+$/g, "")
        .replace(/\s+(?:hai|hain|है|हैं|आहे)$/i, "")
        .trim();
      if (
        cleaned.length >= 2 &&
        cleaned.split(/\s+/).length <= 3 &&
        /^[A-Za-z\u0900-\u097F\s]+$/.test(cleaned) &&
        parseHindiNumber(cleaned) === null
      ) {
        const formatted = cleaned
          .split(/\s+/)
          .map((w) =>
            /^[a-z]+$/i.test(w)
              ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
              : w
          )
          .join(" ");
        draft.values.woman_name = formatted;
        draft.meta.woman_name = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      return { matched: false };
    }

    case "pregnancy_month": {
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.pregnancy_month !== undefined) {
        draft.values.pregnancy_month = ext.values.pregnancy_month;
        const needsCheck =
          ext.values.pregnancy_month < 1 || ext.values.pregnancy_month > 9;
        draft.meta.pregnancy_month = {
          status: needsCheck ? "needs_check" : "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true, needsTypoCheck: needsCheck };
      }
      const ord =
        parseHindiOrdinal(trimmed.replace(/[।.,!?]+$/g, "")) ?? soleNumber(trimmed);
      if (ord !== null) {
        draft.values.pregnancy_month = ord;
        const needsCheck = ord < 1 || ord > 9;
        draft.meta.pregnancy_month = {
          status: needsCheck ? "needs_check" : "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true, needsTypoCheck: needsCheck };
      }
      return { matched: false };
    }

    case "weight_kg": {
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.weight_kg !== undefined) {
        draft.values.weight_kg = ext.values.weight_kg;
        const needsCheck =
          ext.values.weight_kg < 25 || ext.values.weight_kg > 150;
        draft.meta.weight_kg = {
          status: needsCheck ? "needs_check" : "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true, needsTypoCheck: needsCheck };
      }
      const num = soleNumber(trimmed);
      if (num !== null) {
        draft.values.weight_kg = num;
        const needsCheck = num < 25 || num > 150;
        draft.meta.weight_kg = {
          status: needsCheck ? "needs_check" : "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true, needsTypoCheck: needsCheck };
      }
      return { matched: false };
    }

    case "iron_given": {
      if (isYes(trimmed)) {
        draft.values.iron_given = true;
        draft.meta.iron_given = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      if (isNo(trimmed)) {
        draft.values.iron_given = false;
        draft.meta.iron_given = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      if (/^not\s+recorded$/i.test(trimmed)) {
        draft.meta.iron_given = {
          status: "not_recorded",
          source_phrase: trimmed,
        };
        return { matched: true };
      }
      // "haan di hai", "nahi di": the question already named the tablets
      const ext = extractDraft(`iron goli ${trimmed}`, draft.lang, now);
      if (ext.values.iron_given !== undefined) {
        draft.values.iron_given = ext.values.iron_given;
        draft.meta.iron_given = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      return { matched: false };
    }

    case "hemoglobin": {
      const ext = extractDraft(trimmed, draft.lang, now);
      const num = ext.values.hemoglobin ?? soleNumber(trimmed);
      if (num === null || num === undefined || (typeof num === "number" && (num <= 0 || num >= 200))) return { matched: false };
      draft.values.hemoglobin = num;
      const needsCheck = implausible("hemoglobin", num);
      draft.meta.hemoglobin = {
        status: num === "not_recorded" ? "not_recorded" : needsCheck ? "needs_check" : "confirmed",
        source_phrase: trimmed,
      };
      return { matched: true, needsTypoCheck: needsCheck };
    }

    case "blood_pressure": {
      // "140 by 90" names itself; "140 90" needs the field name in front
      const ext = [trimmed, `bp ${trimmed}`].map((x) => extractDraft(x, draft.lang, now)).find((x) => x.values.blood_pressure);
      if (!ext) return { matched: false };
      draft.values.blood_pressure = ext.values.blood_pressure;
      const needsCheck = implausible("blood_pressure", ext.values.blood_pressure);
      draft.meta.blood_pressure = { status: needsCheck ? "needs_check" : "confirmed", source_phrase: trimmed };
      return { matched: true, needsTypoCheck: needsCheck };
    }

    default:
      return { matched: false };
  }
}

type Reply = { state: DialogueState; messages: ChatMessage[] };

function askField(working: DialogueState, field: FieldKey, userMsg: ChatMessage, lead?: string): Reply {
  const lang = working.draft.lang;
  return {
    state: { ...working, pending: undefined, currentField: field, retryCount: 0 },
    messages: [
      userMsg,
      makeMsg("assistant", lead ?? getQuestion(lang, field), getChipsForField(lang, field)),
    ],
  };
}

function askNotRecorded(working: DialogueState, field: FieldKey, userMsg: ChatMessage): Reply {
  const lang = working.draft.lang;
  return {
    state: { ...working, currentField: field, pending: { field, kind: "confirm_not_recorded" } },
    messages: [
      userMsg,
      makeMsg("assistant", copyFor(lang).markNotRecorded(shortName(lang, field)), getYesNoChips(lang)),
    ],
  };
}

/** React to a spoken next-visit date. Returns null when the answer holds no date at all. */
function answerNextVisit(working: DialogueState, spoken: SpokenDate, userMsg: ChatMessage): Reply | null {
  const draft = working.draft;
  const lang = draft.lang;
  const tx = copyFor(lang);
  const asking: DialogueState = { ...working, pending: undefined, currentField: "next_visit" };

  switch (spoken.kind) {
    case "none":
      return null;
    case "date":
      // Kept as "assumed" until the worker agrees to the date that is read back.
      draft.values.next_visit = spoken.iso;
      draft.meta.next_visit = {
        status: "assumed",
        source_phrase: userMsg.text.trim(),
        proposed_iso: spoken.iso,
      };
      return {
        state: { ...asking, pending: { field: "next_visit", kind: "confirm_date" }, retryCount: 0 },
        messages: [
          userMsg,
          makeMsg("assistant", tx.confirmDate(dateWithWeekday(spoken.iso, lang)), getYesNoChips(lang)),
        ],
      };
    case "vague": {
      const inWeek = addDaysISO(todayISO(), 7);
      const inMonth = addMonthsClamped(todayISO(), 1);
      return {
        state: asking,
        messages: [
          userMsg,
          makeMsg("assistant", tx.vagueDate(spoken.phrase), [
            { label: dateWithWeekday(inWeek, lang), value: inWeek },
            { label: tx.inOneMonth(formatDisplayDate(inMonth)), value: inMonth },
            { label: tx.notRecorded, value: "not recorded" },
          ]),
        ],
      };
    }
    case "several":
      return {
        state: asking,
        messages: [
          userMsg,
          makeMsg(
            "assistant",
            tx.severalDates(spoken.dates.map(formatDisplayDate).join(" / ")),
            spoken.dates.map((iso) => ({ label: dateWithWeekday(iso, lang), value: iso }))
          ),
        ],
      };
    case "not_future":
      return askField(asking, "next_visit", userMsg, tx.notFuture(formatDisplayDate(spoken.iso)));
  }
}

/** Fill other fields mentioned in an answer, only where nothing is recorded yet. */
function mergeOtherFields(draft: VisitDraft, utterance: string, except?: FieldKey): boolean {
  const cross = extractDraft(utterance, draft.lang);
  let merged = false;
  for (const k of QUESTION_ORDER) {
    if (k !== except && cross.meta[k].status !== "missing" && draft.meta[k].status === "missing") {
      (draft.values as Record<string, unknown>)[k] = cross.values[k];
      draft.meta[k] = cross.meta[k];
      merged = true;
    }
  }
  return merged;
}

/** Take a value for `field` out of the answer and move on; null when there is none. */
function answerField(
  working: DialogueState,
  field: FieldKey,
  utterance: string,
  userMsg: ChatMessage
): Reply | null {
  const draft = working.draft;
  const lang = draft.lang;
  // "pata nahi" holds no value. Iron alone accepts the literal "not recorded" chip directly.
  const ironChip = field === "iron_given" && /^not\s+recorded$/i.test(utterance.trim());
  if (saysNotRecorded(utterance) && !ironChip) return null;

  if (field === "next_visit") {
    return answerNextVisit(working, parseSpokenDate(utterance), userMsg);
  }
  const parsed = parseDirectFieldAnswer(field, utterance, draft);
  if (!parsed.matched) return null;
  if (parsed.needsTypoCheck) {
    const typo = typoQuestion(lang, field, draft.values[field]);
    return {
      state: { ...working, currentField: field, pending: { field, kind: "confirm_typo" }, retryCount: 0 },
      messages: [
        userMsg,
        makeMsg("assistant", typo.text, typo.chips),
      ],
    };
  }
  const adv = advanceToNextQuestion({ ...working, pending: undefined });
  return { state: adv.state, messages: [userMsg, ...adv.messages] };
}

/** Handle the user's answer in the dialogue state machine. */
export function handleAnswer(state: DialogueState, utterance: string): Reply {
  const userMsg = makeMsg("user", utterance);
  const nextDraft = cloneDraft(state.draft);
  const working: DialogueState = { ...state, draft: nextDraft };
  const lang = nextDraft.lang;
  const tx = copyFor(lang);
  const intent = detectIntent(utterance);
  const advance = (): Reply => {
    const adv = advanceToNextQuestion({ ...working, pending: undefined });
    return { state: adv.state, messages: [userMsg, ...adv.messages] };
  };

  // ── 1. Handle pending confirmations ──────────────────────────────────────
  if (working.pending) {
    const { field, kind } = working.pending;

    if (kind === "bulk_offer") {
      if (intent === "yes") {
        for (const f of QUESTION_ORDER) {
          if (f === "woman_name") continue;
          if (nextDraft.meta[f]?.status === "missing") {
            if (f === "hemoglobin") {
              nextDraft.values.hemoglobin = "not_recorded";
            }
            nextDraft.meta[f] = { status: "not_recorded" };
          }
        }
        const fin = finishState(working);
        return { state: fin.state, messages: [userMsg, ...fin.messages] };
      }
      // Answering one by one; anything already said in this reply still counts
      mergeOtherFields(nextDraft, utterance);
      return advance();
    }

    if (kind === "confirm_date") {
      const proposed = nextDraft.values.next_visit;
      const spoken = parseSpokenDate(utterance);
      const sameDate = spoken.kind === "date" && spoken.iso === proposed;
      if (intent === "yes" || sameDate) {
        nextDraft.meta.next_visit = { ...nextDraft.meta.next_visit, status: "confirmed" };
        return advance();
      }
      if (intent === null && spoken.kind === "none") {
        return {
          state: working,
          messages: [
            userMsg,
            makeMsg(
              "assistant",
              `${tx.yesNoOnly} ${proposed ? tx.confirmDate(dateWithWeekday(proposed, lang)) : ""}`.trim(),
              getYesNoChips(lang)
            ),
          ],
        };
      }
      // Refused or replaced: the proposal is gone, nothing is kept in its place.
      delete nextDraft.values.next_visit;
      nextDraft.meta.next_visit = { status: "missing" };
      if (intent === "not_recorded") return askNotRecorded(working, "next_visit", userMsg);
      return answerNextVisit(working, spoken, userMsg) ?? askField(working, "next_visit", userMsg);
    }

    if (intent === "yes") {
      if (kind === "confirm_not_recorded") {
        delete nextDraft.values[field];
        if (field === "hemoglobin") nextDraft.values.hemoglobin = "not_recorded";
        nextDraft.meta[field] = {
          status: "not_recorded",
          source_phrase: nextDraft.meta[field]?.source_phrase ?? utterance,
        };
      } else {
        nextDraft.meta[field] = {
          ...nextDraft.meta[field],
          status: "confirmed",
          note: undefined,
        };
      }
      return advance();
    }
    if (intent === "no") {
      if (kind === "confirm_typo") {
        delete nextDraft.values[field];
        nextDraft.meta[field] = { status: "missing" };
      }
      return askField(working, field, userMsg);
    }
    // "nahi, 58 kilo": the value itself answers the question
    const direct = answerField({ ...working, pending: undefined }, field, utterance, userMsg);
    if (direct) return direct;
    return {
      state: working,
      messages: [
        userMsg,
        makeMsg(
          "assistant",
          `${tx.yesNoOnly} ${
            kind === "confirm_not_recorded"
              ? tx.markNotRecorded(shortName(lang, field))
              : tx.isThisRight(shortName(lang, field), String(nextDraft.values[field]))
          }`,
          getYesNoChips(lang)
        ),
      ],
    };
  }

  // ── 2. Handle direct answer to currentField ──────────────────────────────
  const field = working.currentField;
  if (!field) {
    const fin = finishState(working);
    return { state: fin.state, messages: [userMsg, ...fin.messages] };
  }

  // Special check: woman_name can NEVER be not recorded
  if (field === "woman_name" && (intent === "not_recorded" || intent === "no")) {
    return {
      state: { ...working, retryCount: working.retryCount + 1 },
      messages: [userMsg, makeMsg("assistant", tx.nameRequired)],
    };
  }

  const answered = answerField(working, field, utterance, userMsg);
  if (answered) return answered;

  // A plain "no" to a reading means there is none; for iron it already meant "not given".
  if (intent === "no" || intent === "not_recorded") {
    return askNotRecorded(working, field, userMsg);
  }
  const wantsNumber =
    field === "hemoglobin" || field === "weight_kg" || field === "pregnancy_month";
  if (intent === "yes" && wantsNumber) {
    return askField(working, field, userMsg, tx.sayNumber);
  }

  // ── 3. Cross-field extraction: maybe user gave a DIFFERENT field's value ──
  if (mergeOtherFields(nextDraft, utterance, field)) {
    return advance();
  }

  // ── 4. Gibberish / unparseable: re-ask once, then offer chips ────────────
  const question = getQuestion(lang, field);
  if (working.retryCount === 0) {
    return {
      state: { ...working, retryCount: 1 },
      messages: [userMsg, makeMsg("assistant", tx.notUnderstood(question))],
    };
  }

  return {
    state: { ...working, retryCount: working.retryCount + 1 },
    messages: [
      userMsg,
      makeMsg("assistant", tx.chooseBelow(question), getChipsForField(lang, field)),
    ],
  };
}

const CORRECTION_FIELD_CHIPS: QuickReplyChip[] = [
  { label: "Naam", value: "naam" },
  { label: "Mahina", value: "mahina" },
  { label: "Weight", value: "weight" },
  { label: "Iron", value: "iron" },
  { label: "Hemoglobin", value: "hemoglobin" },
  { label: "Next visit", value: "next visit" },
];

const CORRECTABLE_FIELDS: FieldKey[] = [
  "woman_name",
  "pregnancy_month",
  "weight_kg",
  "iron_given",
  "hemoglobin",
  "next_visit",
  "blood_pressure",
];

function formatCorrectionLabel(field: FieldKey, draft: VisitDraft): string {
  const val = draft.values[field];
  const lang = draft.lang;
  const name = shortName(lang, field);
  if (draft.meta[field]?.status === "not_recorded" || val === "not_recorded") {
    return `${name} ${copyFor(lang).notRecorded.toLowerCase()}`;
  }
  if (field === "weight_kg") return lang === "hi" ? `${name} ${val} किलो` : lang === "hinglish" ? `Weight ${val} kilo` : `${name} ${val} kg`;
  if (field === "iron_given") {
    return `${name} ${getYesNoChips(lang)[val ? 0 : 1].label.toLowerCase()}`;
  }
  if ((field === "next_visit" || field === "visit_date") && typeof val === "string") {
    return `${name} ${formatDisplayDate(val)}`;
  }
  return `${name} ${val}`;
}

/**
 * Apply a single-field (or multi-field) correction utterance to a VisitDraft.
 * Updates ONLY the fields found in the utterance, sets status to "confirmed"
 * (or "needs_check" if out of typo range), and preserves every other field.
 */
export function applyCorrectionUtterance(
  draft: VisitDraft,
  utterance: string
): {
  draft: VisitDraft;
  updatedFields: FieldKey[];
  reply: string;
  chips?: QuickReplyChip[];
} {
  const nextDraft = cloneDraft(draft);
  const trimmed = utterance.trim();
  const ext = extractDraft(trimmed, draft.lang);
  const updatedFields: FieldKey[] = [];

  for (const k of CORRECTABLE_FIELDS) {
    if (ext.meta[k].status !== "missing") {
      (nextDraft.values as Record<string, unknown>)[k] = ext.values[k];
      const nextStatus =
        ext.meta[k].status === "needs_check"
          ? "needs_check"
          : ext.meta[k].status === "not_recorded"
          ? "not_recorded"
          : "confirmed";
      nextDraft.meta[k] = {
        ...ext.meta[k],
        status: nextStatus,
        source_phrase: ext.meta[k].source_phrase ?? trimmed,
      };
      updatedFields.push(k);
    }
  }

  // Also handle explicit "<field> not recorded" corrections
  if (
    updatedFields.length === 0 &&
    /not\s+recorded|nahi\s+pata|pata\s+nahi/i.test(trimmed)
  ) {
    const fieldMentionMap: Array<[RegExp, FieldKey]> = [
      [/\b(?:weight|wajan|वजन|वज़न)\b/i, "weight_kg"],
      [/\b(?:mahina|month|महीना)\b/i, "pregnancy_month"],
      [/\b(?:iron|goli|आयरन|गोली)\b/i, "iron_given"],
      [/\b(?:hb|hemoglobin|haemoglobin|हीमोग्लोबिन)\b/i, "hemoglobin"],
      [/\b(?:next\s+visit|agli\s+visit|अगली)\b/i, "next_visit"],
      [/\b(?:bp|blood\s+pressure)\b/i, "blood_pressure"],
    ];
    for (const [re, f] of fieldMentionMap) {
      if (re.test(trimmed)) {
        if (f === "hemoglobin") {
          nextDraft.values.hemoglobin = "not_recorded";
        } else {
          delete nextDraft.values[f];
        }
        nextDraft.meta[f] = {
          status: "not_recorded",
          source_phrase: trimmed,
        };
        updatedFields.push(f);
      }
    }
  }

  if (updatedFields.length === 0) {
    return {
      draft: nextDraft,
      updatedFields: [],
      reply: copyFor(draft.lang).correctionNotFound,
      chips: CORRECTION_FIELD_CHIPS,
    };
  }

  const parts = updatedFields.map((f) => formatCorrectionLabel(f, nextDraft));
  return {
    draft: nextDraft,
    updatedFields,
    reply: copyFor(draft.lang).corrected(parts.join(", ")),
  };
}
