/**
 * spokenIntent.ts – Reads short spoken replies: yes, no, or "I don't know / not recorded".
 *
 * Deliberately strict: a reply counts as yes or no only when every word in it supports that
 * reading, so "haan nahi" or "nahi, 56 kilo" is never mistaken for a plain answer.
 */

import { UNKNOWN_PATTERN } from "./extract";

export type SpokenIntent = "yes" | "no" | "not_recorded";

const STRONG_YES = new Set([
  "haan", "han", "haa", "ha", "haanji", "yes", "yeah", "yep", "yup", "y",
  "हाँ", "हां", "हा", "हाँजी", "हांजी", "होय", "हो", "चालेल",
]);
/** Agree on their own, but negated by "nahi" ("sahi nahi hai"). */
const SOFT_YES = new Set([
  "theek", "thik", "thek", "sahi", "bilkul", "ok", "okay", "correct", "right", "sure", "pakka",
  "ठीक", "सही", "बिल्कुल", "बिलकुल", "पक्का", "बरोबर", "नक्की", "ओके",
]);
const NO = new Set([
  "nahi", "nahin", "nahee", "nai", "no", "nope", "not", "galat", "wrong", "incorrect", "n",
  "नहीं", "नही", "गलत", "ग़लत", "नाही", "नको", "चूक", "चुकीचे", "चुकीचं",
]);
const FILLER = new Set([
  "ji", "jee", "hai", "hain", "ye", "yeh", "na", "a", "it", "is", "its", "it's", "that", "thats",
  "that's", "this", "the", "bhi", "to", "kar", "do", "dijiye", "karo", "please", "didi",
  "जी", "है", "हैं", "ये", "यह", "ना", "तो", "कर", "दो", "दीजिए", "करो", "दीदी",
  "आहे", "हे", "ते", "करा", "ताई",
]);

const NOT_RECORDED = new RegExp(
  `(?:^|[\\s,।.])(?:${UNKNOWN_PATTERN}` +
    "|(?:nahi|nahin)\\s+(?:hua|hui|kiya|ki|karwaya|mila|mili)|(?:jaanch|janch)\\s+(?:nahi|nahin)|skip|chhod\\s+do|chhodo" +
    "|नहीं\\s+(?:हुआ|हुई|किया|की|मिला|मिली)|(?:जांच|जाँच)\\s+नहीं|छोड़\\s+दो|छोड़ो" +
    "|(?:तपासणी|तपास)\\s+(?:झाली\\s+)?नाही|झाली\\s+नाही|सोडा" +
    ")(?=[\\s,।.!?]|$)",
  "i"
);

/** "pata nahi", "check nahi hua", "not recorded", "माहीत नाही" … */
export function saysNotRecorded(utterance: string): boolean {
  return NOT_RECORDED.test(utterance.normalize("NFC").trim().toLowerCase());
}

const NORMALISED = (set: Set<string>) =>
  new Set(Array.from(set).map((w) => w.normalize("NFC")));
const [S_YES, W_YES, S_NO, S_FILL] = [STRONG_YES, SOFT_YES, NO, FILLER].map(NORMALISED);

export function detectIntent(utterance: string): SpokenIntent | null {
  if (saysNotRecorded(utterance)) return "not_recorded";
  const words = utterance
    .normalize("NFC")
    .toLowerCase()
    .split(/[\s,।.!?;:–—-]+/)
    .filter(Boolean);
  if (words.length === 0) return null;

  let strongYes = false;
  let softYes = false;
  let no = false;
  for (const w of words) {
    if (S_YES.has(w)) strongYes = true;
    else if (W_YES.has(w)) softYes = true;
    else if (S_NO.has(w)) no = true;
    else if (!S_FILL.has(w)) return null;
  }
  if (no) return strongYes ? null : "no";
  if (strongYes || softYes) return "yes";
  // A lone "ji" agrees; a lone "na" refuses.
  if (words.every((w) => w === "ji" || w === "jee" || w === "जी")) return "yes";
  if (words.every((w) => w === "na" || w === "ना")) return "no";
  return null;
}
