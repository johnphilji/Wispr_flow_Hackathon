/**
 * dialogue.ts – Pure dialogue state machine for ASHA Voice Register.
 *
 * Asks one short question at a time about missing fields, handles
 * "not recorded" confirmations, bulk-offer after 2 questions, typo checks,
 * cross-field extraction, and gibberish retries without blocking.
 */

import type { FieldKey, VisitDraft } from "./types";
import type { AppLang } from "./lang";
import { extractDraft } from "./extract";
import { parseHindiNumber, parseHindiOrdinal } from "./hindiNumbers";
import { addDaysISO, todayISO } from "./dates";

export type PendingKind = "confirm_not_recorded" | "confirm_typo" | "bulk_offer";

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

const QUESTIONS_BY_LANG: Record<AppLang, Record<FieldKey, string>> = {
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

const QUESTIONS = QUESTIONS_BY_LANG.hi;

function getQuestion(lang: AppLang, field: FieldKey): string {
  return (QUESTIONS_BY_LANG[lang] ?? QUESTIONS_BY_LANG.hi)[field];
}

const DONE_MSG_BY_LANG: Record<AppLang, string> = {
  hi: "Sab jaankari mil gayi. Ab ek baar check kar lijiye.",
  en: "All details captured. Please review and confirm.",
  mr: "सर्व माहिती मिळाली आहे. कृपया एकदा तपासून पहा.",
};

const BULK_MSG_BY_LANG: Record<AppLang, string> = {
  hi: "Baaki bachi jaankari ko 'not recorded' kar dein?",
  en: "Mark the remaining fields as 'not recorded'?",
  mr: "उरलेली माहिती 'नोंद नाही' (not recorded) म्हणून ठेवायची का?",
};

const FIELD_SHORT_NAMES: Record<FieldKey, string> = {
  woman_name: "Naam",
  pregnancy_month: "Mahina",
  weight_kg: "Wajan",
  iron_given: "Iron ki goli",
  hemoglobin: "Hemoglobin",
  next_visit: "Agli visit",
  blood_pressure: "Blood pressure",
  visit_date: "Visit date",
};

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
  if (lang === "en") {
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
  return CHIPS_FOR_FIELD[field];
}

const YES_NO_CHIPS: QuickReplyChip[] = [
  { label: "Haan", value: "Haan" },
  { label: "Nahi", value: "Nahi" },
];

function getYesNoChips(lang: AppLang): QuickReplyChip[] {
  if (lang === "en") return [{ label: "Yes", value: "Haan" }, { label: "No", value: "Nahi" }];
  if (lang === "mr") return [{ label: "होय", value: "Haan" }, { label: "नाही", value: "Nahi" }];
  return YES_NO_CHIPS;
}

const BULK_OFFER_CHIPS: QuickReplyChip[] = [
  { label: "Haan", value: "Haan" },
  { label: "Nahi, ek ek poochho", value: "Nahi, ek ek poochho" },
];

function getBulkOfferChips(lang: AppLang): QuickReplyChip[] {
  if (lang === "en") return [{ label: "Yes", value: "Haan" }, { label: "No, ask one by one", value: "Nahi, ek ek poochho" }];
  if (lang === "mr") return [{ label: "होय", value: "Haan" }, { label: "नाही, एक एक विचारा", value: "Nahi, ek ek poochho" }];
  return BULK_OFFER_CHIPS;
}

let msgCounter = 0;
function makeMsg(
  sender: "assistant" | "user",
  text: string,
  chips?: QuickReplyChip[]
): ChatMessage {
  msgCounter += 1;
  return { id: `msg-${msgCounter}`, sender, text, chips };
}

function isYes(utterance: string): boolean {
  const t = utterance.trim().toLowerCase();
  return /^(?:haan|ha|han|हाँ|हां|ji|yes|y|theek|sahi|ठीक|सही|ok|okay)(?:\s+hai|\s+hain)?$/i.test(
    t
  );
}

function isNo(utterance: string): boolean {
  const t = utterance.trim().toLowerCase();
  return /^(?:nahi|nahin|नहीं|no|n|galat|na)(?:\s+hai)?$/i.test(t);
}

function isNotRecordedIntent(utterance: string): boolean {
  const t = utterance.trim().toLowerCase();
  return /\b(?:nahi|nahin|pata\s+nahi|nahi\s+pata|maloom\s+nahi|check\s+nahi\s+hua|jaanch\s+nahi\s+hui|available\s+nahi|not\s+recorded|not\s+checked|not\s+available)\b|नहीं|पता\s+नहीं|जांच\s+नहीं/i.test(
    t
  );
}

function cloneDraft(draft: VisitDraft): VisitDraft {
  return {
    ...draft,
    values: { ...draft.values },
    meta: { ...draft.meta },
  };
}

function findNextNeedsCheck(draft: VisitDraft): FieldKey | undefined {
  return QUESTION_ORDER.find((f) => draft.meta[f]?.status === "needs_check");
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
      makeMsg("assistant", DONE_MSG_BY_LANG[lang] ?? DONE_MSG_BY_LANG.hi),
    ],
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
    const val = state.draft.values[typoField];
    const typoText =
      lang === "en"
        ? `${FIELD_SHORT_NAMES[typoField]} is ${val} — Is this right?`
        : lang === "mr"
        ? `${FIELD_SHORT_NAMES[typoField]} ${val} दिले आहे — हे बरोबर आहे का?`
        : `${FIELD_SHORT_NAMES[typoField]} ${val} diya hai — Ye sahi hai?`;
    return {
      state: {
        ...state,
        pending: { field: typoField, kind: "confirm_typo" },
        currentField: typoField,
        retryCount: 0,
      },
      messages: [makeMsg("assistant", typoText, getYesNoChips(lang))],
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
          BULK_MSG_BY_LANG[lang] ?? BULK_MSG_BY_LANG.hi,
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
      if (isNotRecordedIntent(trimmed)) return { matched: false };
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
      const cleaned = trimmed.replace(/[।.,!?]+$/g, "").trim();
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
      const ord = parseHindiOrdinal(trimmed.replace(/[।.,!?]+$/g, ""));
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
      const num = parseHindiNumber(trimmed.replace(/[।.,!?]+$/g, ""));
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
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.iron_given !== undefined) {
        draft.values.iron_given = ext.values.iron_given;
        draft.meta.iron_given = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      return { matched: false };
    }

    case "hemoglobin": {
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.hemoglobin !== undefined) {
        draft.values.hemoglobin = ext.values.hemoglobin;
        draft.meta.hemoglobin = {
          status:
            ext.values.hemoglobin === "not_recorded"
              ? "not_recorded"
              : "confirmed",
          source_phrase: trimmed,
        };
        return { matched: true };
      }
      const num = parseHindiNumber(trimmed.replace(/[।.,!?]+$/g, ""));
      if (num !== null && num > 0 && num < 30) {
        draft.values.hemoglobin = num;
        draft.meta.hemoglobin = { status: "confirmed", source_phrase: trimmed };
        return { matched: true };
      }
      return { matched: false };
    }

    case "next_visit": {
      const ext = extractDraft(trimmed, draft.lang, now);
      if (ext.values.next_visit !== undefined) {
        draft.values.next_visit = ext.values.next_visit;
        draft.meta.next_visit = {
          ...ext.meta.next_visit,
          status: "assumed",
          source_phrase: trimmed,
        };
        return { matched: true };
      }
      // Bare number of days e.g. "7"
      const days = parseHindiNumber(trimmed.replace(/[।.,!?]/g, ""));
      if (days !== null && days > 0 && days <= 365) {
        const proposed = addDaysISO(todayISO(now), Math.round(days));
        draft.values.next_visit = proposed;
        draft.meta.next_visit = {
          status: "assumed",
          source_phrase: trimmed,
          proposed_iso: proposed,
          note: `Proposed +${Math.round(days)} days`,
        };
        return { matched: true };
      }
      return { matched: false };
    }

    default:
      return { matched: false };
  }
}

/** Handle the user's answer in the dialogue state machine. */
export function handleAnswer(
  state: DialogueState,
  utterance: string
): { state: DialogueState; messages: ChatMessage[] } {
  const userMsg = makeMsg("user", utterance);
  const nextDraft = cloneDraft(state.draft);
  const working: DialogueState = { ...state, draft: nextDraft };

  // ── 1. Handle pending confirmations ──────────────────────────────────────
  if (working.pending) {
    const { field, kind } = working.pending;

    if (kind === "confirm_not_recorded") {
      if (isYes(utterance)) {
        if (field === "hemoglobin") {
          nextDraft.values.hemoglobin = "not_recorded";
        }
        nextDraft.meta[field] = {
          status: "not_recorded",
          source_phrase: nextDraft.meta[field]?.source_phrase ?? utterance,
        };
        const adv = advanceToNextQuestion({ ...working, pending: undefined });
        return { state: adv.state, messages: [userMsg, ...adv.messages] };
      }
      if (isNo(utterance)) {
        return {
          state: { ...working, pending: undefined, currentField: field, retryCount: 0 },
          messages: [
            userMsg,
            makeMsg("assistant", QUESTIONS[field], CHIPS_FOR_FIELD[field]),
          ],
        };
      }
      return {
        state: working,
        messages: [
          userMsg,
          makeMsg(
            "assistant",
            `Kripaya Haan ya Nahi bolein. ${FIELD_SHORT_NAMES[field]} ko 'not recorded' likh doon?`,
            YES_NO_CHIPS
          ),
        ],
      };
    }

    if (kind === "confirm_typo") {
      if (isYes(utterance)) {
        nextDraft.meta[field] = {
          ...nextDraft.meta[field],
          status: "confirmed",
          note: undefined,
        };
        const adv = advanceToNextQuestion({ ...working, pending: undefined });
        return { state: adv.state, messages: [userMsg, ...adv.messages] };
      }
      if (isNo(utterance)) {
        delete nextDraft.values[field];
        nextDraft.meta[field] = { status: "missing" };
        return {
          state: { ...working, pending: undefined, currentField: field, retryCount: 0 },
          messages: [
            userMsg,
            makeMsg("assistant", QUESTIONS[field], CHIPS_FOR_FIELD[field]),
          ],
        };
      }
      return {
        state: working,
        messages: [
          userMsg,
          makeMsg("assistant", "Ye sahi hai? Kripaya Haan ya Nahi batayein.", YES_NO_CHIPS),
        ],
      };
    }

    if (kind === "bulk_offer") {
      if (isYes(utterance)) {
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
      // User wants to answer one by one
      const adv = advanceToNextQuestion({ ...working, pending: undefined });
      return { state: adv.state, messages: [userMsg, ...adv.messages] };
    }
  }

  // ── 2. Handle direct answer to currentField ──────────────────────────────
  const field = working.currentField;
  if (!field) {
    const fin = finishState(working);
    return { state: fin.state, messages: [userMsg, ...fin.messages] };
  }

  // Special check: woman_name can NEVER be not recorded
  if (field === "woman_name" && isNotRecordedIntent(utterance)) {
    return {
      state: { ...working, retryCount: working.retryCount + 1 },
      messages: [
        userMsg,
        makeMsg("assistant", "Naam zaroori hai, 'not recorded' nahi ho sakta. Naam bataiye."),
      ],
    };
  }

  // Check not-recorded intent for weight, hemoglobin, next_visit, pregnancy_month
  if (
    (field === "weight_kg" ||
      field === "hemoglobin" ||
      field === "next_visit" ||
      field === "pregnancy_month") &&
    isNotRecordedIntent(utterance)
  ) {
    return {
      state: {
        ...working,
        pending: { field, kind: "confirm_not_recorded" },
      },
      messages: [
        userMsg,
        makeMsg(
          "assistant",
          `${FIELD_SHORT_NAMES[field]} ko 'not recorded' likh doon?`,
          YES_NO_CHIPS
        ),
      ],
    };
  }

  const parsed = parseDirectFieldAnswer(field, utterance, nextDraft);
  if (parsed.matched) {
    if (parsed.needsTypoCheck) {
      return {
        state: {
          ...working,
          pending: { field, kind: "confirm_typo" },
          retryCount: 0,
        },
        messages: [
          userMsg,
          makeMsg(
            "assistant",
            `${FIELD_SHORT_NAMES[field]} ${nextDraft.values[field]} — Ye sahi hai?`,
            YES_NO_CHIPS
          ),
        ],
      };
    }
    const adv = advanceToNextQuestion(working);
    return { state: adv.state, messages: [userMsg, ...adv.messages] };
  }

  // ── 3. Cross-field extraction: maybe user gave a DIFFERENT field's value ──
  const cross = extractDraft(utterance, nextDraft.lang);
  let crossMerged = false;
  for (const k of QUESTION_ORDER) {
    if (k !== field && cross.meta[k].status !== "missing" && nextDraft.meta[k].status === "missing") {
      (nextDraft.values as Record<string, unknown>)[k] = cross.values[k];
      nextDraft.meta[k] = cross.meta[k];
      crossMerged = true;
    }
  }
  if (crossMerged) {
    const adv = advanceToNextQuestion(working);
    return { state: adv.state, messages: [userMsg, ...adv.messages] };
  }

  // ── 4. Gibberish / unparseable: re-ask once, then offer chips ────────────
  if (working.retryCount === 0) {
    return {
      state: { ...working, retryCount: 1 },
      messages: [
        userMsg,
        makeMsg("assistant", `Samajh nahi aaya. ${QUESTIONS[field]}`),
      ],
    };
  }

  const fallbackChips: QuickReplyChip[] =
    CHIPS_FOR_FIELD[field] ??
    (field === "woman_name"
      ? [{ label: "Sunita", value: "Sunita" }]
      : [{ label: "Not recorded", value: "not recorded" }]);

  return {
    state: { ...working, retryCount: working.retryCount + 1 },
    messages: [
      userMsg,
      makeMsg(
        "assistant",
        `Neeche diye gaye options me se chunein ya dobara likhein: ${QUESTIONS[field]}`,
        fallbackChips
      ),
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
  if (draft.meta[field]?.status === "not_recorded" || val === "not_recorded") {
    return `${FIELD_SHORT_NAMES[field]} not recorded`;
  }
  switch (field) {
    case "woman_name":
      return `Naam ${val}`;
    case "pregnancy_month":
      return `Mahina ${val}`;
    case "weight_kg":
      return `Weight ${val} kilo`;
    case "iron_given":
      return `Iron ki goli ${val ? "haan" : "nahi"}`;
    case "hemoglobin":
      return `Hemoglobin ${val}`;
    case "next_visit":
      return `Agli visit ${val}`;
    case "blood_pressure":
      return `BP ${val}`;
    case "visit_date":
      return `Visit date ${val}`;
  }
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
      reply: "Samajh nahi aaya. Kaun sa badalna hai?",
      chips: CORRECTION_FIELD_CHIPS,
    };
  }

  const parts = updatedFields.map((f) => formatCorrectionLabel(f, nextDraft));
  return {
    draft: nextDraft,
    updatedFields,
    reply: `${parts.join(", ")} kar diya. Baaki same hai.`,
  };
}
