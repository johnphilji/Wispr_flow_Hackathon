/**
 * signs.ts – Danger signs said in a visit, with the words that said them.
 * "chakkar nahi hai" is kept as said-not-there. Only a direct "no" counts as no: leaving out a
 * real sign is worse than showing one that the worker then removes.
 */

import { convertDevanagariDigits } from "../hindiNumbers";

export type SignId =
  | "bleeding"
  | "fits"
  | "blurred_vision"
  | "headache"
  | "swelling"
  | "abdominal_pain"
  | "no_movement"
  | "dizziness"
  | "fever";

export interface SpokenSign {
  id: SignId;
  phrase: string;
  start: number;
  end: number;
  /** False for "sir dard nahi hai". */
  present: boolean;
}

const SIGNS: Array<[SignId, string]> = [
  ["no_movement",
    "(?:baby|bacch?a|bachha|bachcha|बच्चा|बाळ|ಮಗು)\\s+(?:is\\s+|has\\s+)?(?:(?:ghoom|hil|move\\s+kar|घूम|हिल)\\s+(?:nahi|nahin|नहीं)(?:\\s+(?:raha|रहा))?|(?:nahi|nahin|नहीं)\\s+(?:ghoom|hil|घूम|हिल)(?:\\s+(?:raha|रहा))?|not\\s+moving|stopped\\s+moving|हलत\\s+नाही|ಅಲುಗಾಡುತ್ತಿಲ್ಲ)" +
      "|(?:no|less|reduced|loss\\s+of)\\s+(?:fetal\\s+|foetal\\s+|baby\\s+)?(?:movements?|kicks?|kicking)"],
  ["bleeding",
    "(?:khoon|khun|खून|ख़ून|रक्त)\\s+(?:aa|aaya|ja|beh|nikal|आ|जा|बह|निकल|येत|जात)[a-z\\u0900-\\u0963]*(?:\\s+(?:raha|rahi|रहा))?|(?:vaginal\\s+)?bleeding|spotting|रक्तस्राव|रक्तस्त्राव|ब्लीडिंग|ರಕ್ತಸ್ರಾವ"],
  ["fits",
    "jhatke|jhatka|daura\\s+pad[a-z]*|convulsions?|seizures?|fits|mirgi|झटके|दौरा\\s+पड़[\\u0900-\\u0963]*|दौरे|मिर्गी|फिट|आकडी|झटका|ಅಪಸ್ಮಾರ"],
  ["blurred_vision",
    "(?:blurr?(?:ed|y|ing)?|birds?)\\s+(?:of\\s+)?vision|vision\\s+(?:is\\s+)?blurr?[a-z]*|spots\\s+before\\s+(?:the\\s+)?eyes|dhundh?l[a-z]*(?:\\s+(?:dikh|dikhai|dekh|nazar)[a-z]*)?|धुंधल[\\u0900-\\u0963]*(?:\\s+(?:दिख|दिखाई|नज़र|नजर)[\\u0900-\\u0963]*)?|अंधुक|अस्पष्ट\\s+दिस[\\u0900-\\u0963]*|ಮಂಜು\\s*ದೃಷ್ಟಿ|ಮಸುಕು"],
  ["headache",
    "(?:severe\\s+)?head\\s?ache|(?:sir|sar|sirr)\\s*(?:mein\\s+|me\\s+)?(?:bahut\\s+|tez\\s+)?dard|(?:सिर|सर)\\s*(?:में\\s+)?(?:बहुत\\s+|तेज़\\s+|तेज\\s+)?दर्द|सिरदर्द|डोकेदुखी|डोकं\\s+दुख[\\u0900-\\u0963]*|ತಲೆನೋವು"],
  ["swelling",
    "(?:(?:chehre|muh|munh|haath|hath|face|hands?)\\s+(?:(?:aur|and)\\s+(?:haath|hath|chehre|hands?|face)\\s+)?(?:par\\s+|pe\\s+|mein\\s+|me\\s+)?)?(?:soojan|sujan|sujan|swelling|swollen)(?:\\s+(?:in\\s+|on\\s+)?(?:of\\s+|the\\s+|her\\s+)*(?:face|hands?)(?:\\s+(?:and|or)\\s+(?:face|hands?))?)?|सूजन|सुजन|सूज|ಊತ"],
  ["abdominal_pain",
    "(?:severe\\s+)?(?:abdominal|stomach)\\s+pain|pet\\s*(?:mein\\s+|me\\s+)(?:bahut\\s+|tez\\s+)?dard|पेट\\s*(?:में\\s+)(?:बहुत\\s+|तेज़\\s+|तेज\\s+)?दर्द|पोटात\\s+(?:खूप\\s+)?दुख[\\u0900-\\u0963]*|पोटदुखी|ಹೊಟ್ಟೆ\\s*ನೋವು"],
  ["dizziness", "chakkar|dizziness|dizzy|giddiness|चक्कर|ತಲೆಸುತ್ತು"],
  ["fever", "(?:tez\\s+|high\\s+)?(?:bukhar|bukhaar|fever)|बुखार|ताप|ಜ್ವರ"],
];

const EDGE = "(?:^|(?<=[\\s,।.:;(/-]))";
const EDGE_END = "(?=$|[\\s,।.:;)!?/-])";
const NOT_AFTER =
  /^[^,।.;]*?(?:^|\s)(?:nahi|nahin|nahi\s+hai|not|नहीं|नाही|नाहीत|ಇಲ್ಲ)(?!\s+(?:ruk|ja|jaa|theek|thik|kam|utar|रुक|जा|ठीक|कम|उतर|थांब))(?=$|[\s,।.;])/;
/** The "no" belongs to the next thing said after one of these. */
const STOP_AT = /(?:^|\s)(?:hai|hain|ho|aur|lekin|par|magar|but|and|with|है|हैं|और|लेकिन|पर|मगर|आहे|आणि|पण|raha|rahi|रहा|रही|रहे|rahe)(?=$|[\s,।.;])/;
const NO_BEFORE = /(?:^|[\s,।.])(?:no|not|without|denies|koi|कोई|बिना)\s+(?:any\s+|severe\s+)?$/;

export function findSigns(text: string): SpokenSign[] {
  const norm = convertDevanagariDigits(text).toLowerCase();
  const found: SpokenSign[] = [];
  for (const [id, words] of SIGNS) {
    for (const m of Array.from(norm.matchAll(new RegExp(`${EDGE}(?:${words})${EDGE_END}`, "gi")))) {
      const start = m.index!;
      const end = start + m[0].length;
      if (found.some((f) => start < f.end && f.start < end)) continue;
      found.push({ id, phrase: text.slice(start, end), start, end, present: true });
    }
  }
  found.sort((a, b) => a.start - b.start);
  found.forEach((f, i) => {
    if (f.id === "no_movement") return;
    const before = norm.slice(Math.max(0, f.start - 20), f.start);
    const prev = found[i - 1];
    // "no bleeding or swelling": the "or" carries the "no" on
    const carried = prev && !prev.present && NO_BEFORE.test(norm.slice(Math.max(0, prev.start - 20), prev.start)) &&
      /^\s*,?\s*(?:or|nor|ya|या)?\s*$/.test(norm.slice(prev.end, f.start));
    const after = norm.slice(f.end, found[i + 1]?.start ?? f.end + 40).slice(0, 40);
    const stop = STOP_AT.exec(after);
    // "chakkar nahi hai", "bukhar hai nahi"
    const clause = stop ? after.slice(0, stop.index) : after;
    const directlyAfterVerb = /^(?:\s+(?:aa|ho|आ|हो))?(?:\s+(?:hai|raha|rahi|rahe|है|रहा|रही|रहे))?\s+(?:nahi|nahin|नहीं|नाही)(?=$|[\s,।.;])(?!\s+(?:ruk|ja|theek|kam|utar|रुक|जा|ठीक|कम|उतर))/.test(after);
    // "pehle sir dard tha" is over, "pehle se" is not
    const past = /(?:^|[\s,।.])(?:pehle|pahle|pichhli\s+baar|earlier|last\s+time|पहले|पिछली\s+बार|आधी)\s+(?!se\b|से)[^,।.]{0,15}$/.test(norm.slice(Math.max(0, f.start - 35), f.start)) &&
      /^[^,।.]{0,12}\s(?:tha|thi|the|था|थी|थे|होता|होती)(?=$|[\s,।.])/.test(after);
    if (NO_BEFORE.test(before) || carried || NOT_AFTER.test(clause) || directlyAfterVerb || past) f.present = false;
  });
  return found;
}

/** Signs that hold after the whole narration: the last mention of each one counts. */
export function presentSigns(text: string): SpokenSign[] {
  const last = new Map<SignId, SpokenSign>();
  for (const s of findSigns(text)) last.set(s.id, s);
  return Array.from(last.values()).filter((s) => s.present);
}
