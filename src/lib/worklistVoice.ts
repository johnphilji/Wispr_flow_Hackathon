/**
 * worklistVoice.ts – Spoken commands for the due list: ask what is due, or start a visit.
 * It only reads the existing due list and households; it keeps no tasks of its own.
 */

import type { DueItem } from "./dueList";
import { findHouseholdsByName } from "./nameMatch";
import type { HouseholdProfile } from "./types";

export type WorklistCommand =
  | { kind: "list"; scope: "today" | "overdue" | "week" }
  | { kind: "start_visit"; name: string }
  | { kind: "unknown" };

const START =
  /(?:shuru|shuroo|start|begin|open|kholo|शुरू|शुरु|खोलो|सुरू|सुरु|उघडा)/i;
const VISIT = /(?:visit|daura|vizit|mulaqat|विजिट|विज़िट|दौरा|मुलाकात|भेट|व्हिजिट)/i;
const OVERDUE =
  /(?:overdue|over\s+due|late|purane|purani|chhoote|chhute|nikal\s+g[ay]|ओवरड्यू|पुराने|छूटे|थकीत|राहिलेली|उशीर)/i;
const WEEK = /(?:hafte|hafta|week|हफ्ते|हफ़्ते|आठवड)/i;
const LIST =
  /(?:pending|follow|due|kaam|list|batao|bataiye|dikhao|aaj|today|baaki|kis|kahan|पेंडिंग|फॉलो|काम|बताओ|बताइए|दिखाओ|आज|बाकी|सांगा|दाखवा|यादी)/i;

/** Words around the name in "Sunita ka visit shuru karo" / "start visit for Sunita". */
const COMMAND_WORDS = new Set([
  "ka", "ki", "ke", "ko", "kaa", "visit", "vizit", "daura", "mulaqat", "shuru", "shuroo", "start", "begin",
  "open", "kholo", "karo", "kar", "karein", "kare", "kijiye", "karna", "hai", "do", "for", "with", "a", "the",
  "new", "nayi", "naya", "please", "ghar", "aaj", "ab", "se", "my", "s", "at",
  "का", "की", "के", "को", "विजिट", "विज़िट", "दौरा", "मुलाकात", "शुरू", "शुरु", "खोलो", "करो", "कर", "करें",
  "कीजिए", "करना", "है", "दो", "नया", "नई", "घर", "आज", "अब", "से",
  "भेट", "व्हिजिट", "सुरू", "सुरु", "उघडा", "करा", "कर", "नवीन", "ची", "चा", "चे",
].map((w) => w.normalize("NFC")));

export function parseWorklistCommand(utterance: string): WorklistCommand {
  const text = utterance.normalize("NFC").trim().toLowerCase();
  if (!text) return { kind: "unknown" };

  if (START.test(text) && VISIT.test(text)) {
    const name = utterance
      .normalize("NFC")
      .replace(/['’]s\b/gi, " ")
      .split(/[\s,।.!?]+/)
      .filter((w) => w && !COMMAND_WORDS.has(w.toLowerCase()))
      // Marathi joins the possessive to the name: "सुनीताची भेट"
      .map((w) => w.replace(/(?:यांची|यांचा|च्या|ची|चा|चे)$/, ""))
      .join(" ")
      .trim();
    return name ? { kind: "start_visit", name } : { kind: "unknown" };
  }
  if (OVERDUE.test(text)) return { kind: "list", scope: "overdue" };
  if (WEEK.test(text)) return { kind: "list", scope: "week" };
  if (LIST.test(text)) return { kind: "list", scope: "today" };
  return { kind: "unknown" };
}

export type WorklistAnswer =
  | { kind: "list"; scope: "today" | "overdue" | "week"; items: DueItem[] }
  /** Exactly one household carries this name. */
  | { kind: "start"; household: HouseholdProfile }
  /** Several households fit, or the name only sounds similar: the worker picks. */
  | { kind: "choose"; name: string; households: HouseholdProfile[] }
  | { kind: "not_found"; name: string }
  | { kind: "unknown" };

const SCOPE_BUCKETS = {
  today: ["today"],
  overdue: ["overdue"],
  week: ["today", "week"],
} as const;

export function answerWorklistCommand(
  command: WorklistCommand,
  items: DueItem[],
  households: HouseholdProfile[]
): WorklistAnswer {
  if (command.kind === "unknown") return command;
  if (command.kind === "list") {
    const buckets: readonly string[] = SCOPE_BUCKETS[command.scope];
    return {
      kind: "list",
      scope: command.scope,
      items: items.filter((i) => buckets.includes(i.bucket)),
    };
  }
  const { households: found, exact } = findHouseholdsByName(command.name, households);
  if (found.length === 0) return { kind: "not_found", name: command.name };
  if (found.length === 1 && exact) return { kind: "start", household: found[0] };
  return { kind: "choose", name: command.name, households: found };
}
