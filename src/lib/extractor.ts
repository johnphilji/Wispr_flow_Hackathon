/**
 * Rule-based extraction of structured fields from Hindi/Hinglish narration.
 * No LLM, no paid API – purely regex/keyword patterns.
 */

import { toLocalISO } from "./dates";

import type { VisitRecord } from "./types";

// ─── Helpers ────────────────────────────────────────────────────────────────

function norm(text: string): string {
  return text.toLowerCase().replace(/[,।!?]/g, " ").replace(/\s+/g, " ").trim();
}

/** Extract a number from a phrase like "18 saal", "aath mahine" etc. */
function parseHindiNumber(text: string): number | undefined {
  const hindiWords: Record<string, number> = {
    ek: 1, do: 2, teen: 3, char: 4, paanch: 5, chhe: 6, saat: 7, aath: 8,
    nau: 9, das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14,
    pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20,
    ikkees: 21, baaees: 22, tees: 30, chalees: 40, pachaas: 50,
    saath: 60, sattar: 70, aassee: 80, nabbe: 90,
    "ek mahine": 1, "do mahine": 2, "teen mahine": 3,
  };
  for (const [word, val] of Object.entries(hindiWords)) {
    if (text.includes(word)) return val;
  }
  const m = text.match(/\b(\d+(?:\.\d+)?)\b/);
  if (m) return parseFloat(m[1]);
  return undefined;
}

/** Attempt to parse a date string into YYYY-MM-DD */
function parseDate(text: string): string | undefined {
  // dd/mm/yyyy or dd-mm-yyyy
  let m = text.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (m) {
    const day = m[1].padStart(2, "0");
    const month = m[2].padStart(2, "0");
    const year = m[3].length === 2 ? "20" + m[3] : m[3];
    return `${year}-${month}-${day}`;
  }
  // dd Month yyyy
  const monthMap: Record<string, string> = {
    january: "01", february: "02", march: "03", april: "04", may: "05",
    june: "06", july: "07", august: "08", september: "09", october: "10",
    november: "11", december: "12",
    jan: "01", feb: "02", mar: "03", apr: "04", jun: "06", jul: "07",
    aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
  };
  m = text.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
  if (m) {
    const mon = monthMap[m[2].toLowerCase()];
    if (mon) {
      return `${m[3]}-${mon}-${m[1].padStart(2, "0")}`;
    }
  }
  // "aaj" / "today"
  if (/\baaj\b|\btoday\b/.test(text)) {
    return toLocalISO(new Date());
  }
  return undefined;
}

// ─── Main extractor ─────────────────────────────────────────────────────────

export function extractFields(narration: string): Partial<VisitRecord> {
  const t = norm(narration);
  const fields: Partial<VisitRecord> = {};

  // ── Beneficiary name ────────────────────────────────────────────────────
  // "X ke ghar mila", "X ka ghar", "X ko dekha", "naam X hai", "X naam ki"
  const namePatterns = [
    /naam\s+([a-z]+(?:\s+[a-z]+)?)\s+(?:hai|hain|ki|ke)/i,
    /([a-z]+(?:\s+[a-z]+)?)\s+(?:ko|ke|ka)\s+ghar/i,
    /([a-z]+(?:\s+[a-z]+)?)\s+(?:se|ko)\s+(?:milne|mila|mili|dekha|dekhi)/i,
    /([a-z]+(?:\s+[a-z]+)?)\s+(?:naam\s+ki|naam\s+ke)/i,
    /([a-z]+(?:\s+[a-z]+)?)\s+(?:ki\s+bahu|ki\s+maa|ke\s+bachche|ka\s+beta|ki\s+beti)/i,
  ];
  for (const p of namePatterns) {
    const m = t.match(p);
    if (m?.[1]) {
      const candidate = m[1].trim();
      // filter out common words that aren't names
      if (!["aaj", "kal", "kuch", "yahan", "wahan", "unke", "unka", "unki"].includes(candidate)) {
        fields.beneficiary_name = toTitleCase(candidate);
        break;
      }
    }
  }

  // ── Village / locality ──────────────────────────────────────────────────
  // Stopwords that cannot be village names
  const villageStop = new Set([
    "mein", "me", "ko", "se", "ke", "ka", "ki", "hai", "hain", "ghar",
    "rehti", "rehte", "rehta", "aaj", "kal", "wo", "woh", "yahan", "wahan",
    "aur", "bhi", "par", "tha", "thi", "the", "jo", "is", "us", "un",
  ]);

  // Pattern 1: single word immediately before a location marker
  //   e.g. "Rampur gaon", "Sundarpura mohalla"
  const vm1 = t.match(/\b([A-Za-z]+)\s+(?:gaon|gram|mohalla|nagar|pura|pur|tola|colony)\b/i);
  if (vm1?.[1] && !villageStop.has(vm1[1].toLowerCase())) {
    fields.village = toTitleCase(vm1[1].trim());
  }

  // Pattern 2: location marker then single word
  //   e.g. "gaon Rampur", "village Sundarpura"
  if (!fields.village) {
    const vm2 = t.match(/\b(?:gaon|gram|village)\s+([A-Za-z]+)\b/i);
    if (vm2?.[1] && !villageStop.has(vm2[1].toLowerCase())) {
      fields.village = toTitleCase(vm2[1].trim());
    }
  }

  // Pattern 3: "X mein" locality ("Naya Tola mein", "Rampur mein")
  if (!fields.village) {
    const vm3 = t.match(/\b([A-Za-z]+(?:\s+[A-Za-z]+)?)\s+mein\b/i);
    if (vm3?.[1]) {
      const words = vm3[1].trim().toLowerCase().split(/\s+/);
      const lastWord = words[words.length - 1];
      if (!villageStop.has(lastWord)) {
        fields.village = toTitleCase(vm3[1].trim());
      }
    }
  }

  // ── Ward number ─────────────────────────────────────────────────────────
  const wardM = t.match(/ward\s+(?:number|no|nambhar|nambar)?\s*(\d+)/i);
  if (wardM?.[1]) fields.ward_number = wardM[1];

  // ── Age ─────────────────────────────────────────────────────────────────
  const agePatterns = [
    /(\d+)\s*(?:saal|sal|varsh|year|yr|age)/i,
    /(?:umar|age|aayu)\s+(?:hai\s+)?(\d+)/i,
    /umar\s+([a-z]+)\s+(?:saal|sal)/i,
  ];
  for (const p of agePatterns) {
    const m = t.match(p);
    if (m?.[1]) {
      const age = isNaN(Number(m[1])) ? parseHindiNumber(m[1]) : Number(m[1]);
      if (age !== undefined && age > 0 && age < 120) {
        fields.age = age;
        break;
      }
    }
  }

  // ── Sex ─────────────────────────────────────────────────────────────────
  if (/\b(?:mahila|stri|aurat|maa|mata|pregnant|garbhavati|bahu|beti)\b/.test(t)) {
    fields.sex = "F";
  } else if (/\b(?:purush|aadmi|mard|beta|baap|pita|bhaiya)\b/.test(t)) {
    fields.sex = "M";
  }

  // ── Visit date ──────────────────────────────────────────────────────────
  const dateM = parseDate(t);
  if (dateM) {
    fields.visit_date = dateM;
    fields.visit_date_assumed = false;
  }

  // ── Purpose ─────────────────────────────────────────────────────────────
  const purposeKeywords: Record<string, string> = {
    "antenatal|anc|garbh|prenatal|pregnancy check": "Antenatal check-up (ANC)",
    "immunis|teeka|vaccine|vaccination|tikakaran": "Immunisation / Teeka",
    "postnatal|pnc|prasav|delivery ke baad|janm ke baad": "Postnatal check-up (PNC)",
    "diarrhoea|diarrhea|daast|loose motion": "Diarrhoea management",
    "fever|bukhar|bukhaar": "Fever",
    "malaria": "Malaria",
    "tuberculosis|tb|kshay": "TB follow-up",
    "family planning|parivar niyojan|garbhnirodh|contracepti": "Family planning",
    "weight|vajan|weighing": "Child weighing",
    "nutrition|poshan|aahaar|kushalan": "Nutrition counselling",
    "general|samaanya|routine|niyamit": "General / Routine visit",
    "referral|hospital|uplabdh|aage bheja": "Referral follow-up",
    "counsel|salah|jaankari": "Counselling",
  };
  for (const [pattern, label] of Object.entries(purposeKeywords)) {
    if (new RegExp(pattern, "i").test(t)) {
      fields.purpose = label;
      break;
    }
  }

  // ── Pregnancy ───────────────────────────────────────────────────────────
  if (/\b(?:garbhavati|pregnant|pregnancy|anc|antenatal|garbh)\b/.test(t)) {
    fields.is_pregnant = true;
    // pregnancy month
    const pmPatterns = [
      /garbh\s+ka\s+([a-z\d]+)\s+(?:mahina|mahine|month)/i,
      /(\d+)\s*(?:mahine|month|mahina)\s+(?:ki\s+)?garbh/i,
      /(\d+)\s*(?:week|hafte|hafta)\s+pregnant/i,
    ];
    for (const p of pmPatterns) {
      const m = t.match(p);
      if (m?.[1]) {
        let month = isNaN(Number(m[1])) ? parseHindiNumber(m[1]) : Number(m[1]);
        // convert weeks to months
        if (p.source.includes("week|hafte") && month !== undefined) {
          month = Math.round(month / 4.3);
        }
        if (month !== undefined && month >= 1 && month <= 9) {
          fields.pregnancy_month = month;
          break;
        }
      }
    }
  }

  // ── Child weight ─────────────────────────────────────────────────────────
  const wtPatterns = [
    /(?:vajan|weight|wt)\s+(?:hai\s+)?(\d+(?:\.\d+)?)\s*(?:kg|kilo)/i,
    /(\d+(?:\.\d+)?)\s*(?:kg|kilo)\s+(?:vajan|weight|wt)/i,
    /(?:tola|wt|vajan)[^\d]*(\d+(?:\.\d+)?)/i,
  ];
  for (const p of wtPatterns) {
    const m = t.match(p);
    if (m?.[1]) {
      const wt = parseFloat(m[1]);
      if (wt > 0) {
        fields.child_weight_kg = wt;
        break;
      }
    }
  }

  // ── Immunisation ──────────────────────────────────────────────────────
  const vaccineNames = [
    "bcg", "opv", "ipv", "penta", "pentavalent", "pcv", "rota", "rotavirus",
    "dpt", "hepb", "hepatitis", "mmr", "measles", "rubella", "vitamin a",
    "td", "tt", "typhoid", "covid", "jE", "japanese",
  ];
  const givenVaccines: string[] = [];
  for (const v of vaccineNames) {
    if (new RegExp(`\\b${v}\\b`, "i").test(t)) {
      givenVaccines.push(v.toUpperCase());
    }
  }
  if (/\bteeka\b|\bvaccine\b|\btikakaran\b|\bimmunisati/i.test(t) && givenVaccines.length === 0) {
    // mentioned immunisation but specific vaccine not recognised
    fields.immunisation_given = "(unrecognised – please specify)";
  } else if (givenVaccines.length > 0) {
    fields.immunisation_given = givenVaccines.join(", ");
  }

  // ── Services provided ────────────────────────────────────────────────
  const serviceKeywords: string[] = [];
  if (/iron|ife|haemoglobin|anaemia|anemia|khoon/.test(t)) serviceKeywords.push("IFA tablet");
  if (/calcium|calci/.test(t)) serviceKeywords.push("Calcium supplement");
  if (/ors|oral rehydration|paani/.test(t) && /daast|diarrhea|diarrhoea/.test(t)) serviceKeywords.push("ORS");
  if (/contracepti|garbhnirodh|condom|pill|iud|copper-t/.test(t)) serviceKeywords.push("Contraceptive");
  if (/poshan|nutrition|diet|aahaar/.test(t)) serviceKeywords.push("Nutrition counselling");
  if (/teeka|vaccine|immunis/.test(t)) serviceKeywords.push("Immunisation");
  if (/vajan|weigh/.test(t)) serviceKeywords.push("Child weighing");
  if (/referral|aage bheja|hospital bheja/.test(t)) serviceKeywords.push("Referral");
  if (serviceKeywords.length > 0) {
    fields.services_provided = serviceKeywords.join(", ");
  }

  // ── Referral ──────────────────────────────────────────────────────────
  const refM = t.match(/(?:referral|refer|aage bheja|hospital bheja)\s+(?:kiya|ki|ko)?\s*([a-z\s]+)?/i);
  if (refM) {
    fields.referral = refM[1] ? toTitleCase(refM[1].trim()) : "Yes (destination not specified)";
  }

  // ── Next visit date ───────────────────────────────────────────────────
  const nextDatePatterns = [
    /(?:agali|agli|next|dobara)\s+(?:mulaakat|visit|bar)\s+(?:ka\s+)?(?:date|taareekh)?\s*(?:hai\s+)?(.+?)(?:\s*$|\s*(?:hai|hogi|ko))/i,
    /(?:dobara|agala)\s+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
  ];
  for (const p of nextDatePatterns) {
    const m = t.match(p);
    if (m?.[1]) {
      const nd = parseDate(m[1]);
      if (nd) {
        fields.next_visit_date = nd;
        break;
      }
    }
  }

  return fields;
}

// ─── Utility ────────────────────────────────────────────────────────────────

function toTitleCase(str: string): string {
  return str
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Apply a single-field correction to a draft's fields */
export function applyCorrection(
  fields: Partial<VisitRecord>,
  fieldKey: keyof VisitRecord,
  rawValue: string
): Partial<VisitRecord> {
  const updated = { ...fields };

  switch (fieldKey) {
    case "age": {
      const n = parseHindiNumber(rawValue) ?? parseFloat(rawValue);
      if (!isNaN(n)) updated.age = n;
      break;
    }
    case "child_weight_kg": {
      const n = parseFloat(rawValue.replace(/[^\d.]/g, ""));
      if (!isNaN(n)) updated.child_weight_kg = n;
      break;
    }
    case "pregnancy_month": {
      const n = parseHindiNumber(rawValue) ?? parseInt(rawValue);
      if (!isNaN(n)) updated.pregnancy_month = n;
      break;
    }
    case "visit_date":
    case "next_visit_date": {
      const d = parseDate(rawValue);
      if (d) {
        (updated as Record<string, unknown>)[fieldKey] = d;
        if (fieldKey === "visit_date") updated.visit_date_assumed = false;
      }
      break;
    }
    case "sex": {
      const lv = rawValue.toLowerCase();
      if (/^(f|female|mahila|stri|aurat)$/.test(lv)) updated.sex = "F";
      else if (/^(m|male|purush|aadmi|mard)$/.test(lv)) updated.sex = "M";
      else updated.sex = "Other";
      break;
    }
    case "is_pregnant": {
      const lv = rawValue.toLowerCase();
      updated.is_pregnant = /^(h|y|yes|haan|ha|haa|true)$/.test(lv);
      break;
    }
    default: {
      (updated as Record<string, unknown>)[fieldKey] = rawValue;
    }
  }

  return updated;
}

