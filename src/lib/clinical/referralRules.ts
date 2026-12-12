/**
 * referralRules.ts – Compares what the worker said with the referral limits printed in the ASHA
 * training books, and names the book and page. It does not diagnose and gives no treatment: the
 * ANM or doctor decides. Nothing is compared until the value is understood and plausible.
 *
 * Changing a number here means changing what a health worker is told. Keep the source with it.
 */

import { implausible, parseBp } from "../plausible";
import type { ActivityModule, FieldKey, FieldMeta, ReferralRecord, UniversalActivity, VisitRecord, VisitValues } from "../types";
import { readPregnancyDetails } from "./pregnancy";
import { presentSigns, type SignId } from "./signs";

/** refer_now: "immediate" in the book. refer: to be seen by ANM / PHC. watch: tell the ANM. */
export type ReferralLevel = "refer_now" | "refer" | "watch";

export type RuleId =
  | `sign_${SignId}`
  | "high_bp"
  | "severe_anaemia"
  | "anaemia"
  | "age_under_19"
  | "age_over_40"
  | "newborn_very_low_weight"
  | "newborn_low_weight"
  | "newborn_fever"
  | "newborn_cold"
  | "newborn_feeding"
  | "newborn_limp"
  | "newborn_weak_cry"
  | "newborn_chest"
  | "newborn_cord"
  | "newborn_yellow"
  | "mother_heavy_bleeding"
  | "adult_high_bp"
  | "high_sugar";

export const SOURCES = {
  m6: { book: "ASHA Module 6", url: "https://nhm.gov.in/images/pdf/communitisation/asha/book-no-6.pdf" },
  cert: {
    book: "Supplementary Book for ASHA Certification",
    url: "https://nhsrcindia.org/sites/default/files/2025-05/Supplementary%20Book_ASHA%20Certification.pdf",
  },
  ncd: {
    book: "ASHA NCD Module",
    url: "https://nhsrcindia.org/sites/default/files/2021-06/ASHA%20NCD%20Module-English.pdf",
  },
} as const;

interface Rule {
  level: ReferralLevel;
  source: keyof typeof SOURCES;
  page: string;
}

export const RULES: Record<RuleId, Rule> = {
  sign_bleeding: { level: "refer_now", source: "m6", page: "30" },
  sign_no_movement: { level: "refer_now", source: "m6", page: "30" },
  sign_abdominal_pain: { level: "refer_now", source: "m6", page: "30" },
  sign_blurred_vision: { level: "refer_now", source: "m6", page: "30" },
  sign_swelling: { level: "refer_now", source: "m6", page: "31" },
  sign_fits: { level: "refer_now", source: "m6", page: "31" },
  // Immediate together with blurred vision; on its own it still has to be looked at
  sign_headache: { level: "refer", source: "m6", page: "30" },
  sign_dizziness: { level: "refer", source: "m6", page: "30" },
  sign_fever: { level: "refer", source: "m6", page: "32" },
  high_bp: { level: "refer_now", source: "cert", page: "53" },
  severe_anaemia: { level: "refer_now", source: "m6", page: "28" },
  anaemia: { level: "watch", source: "m6", page: "28" },
  age_under_19: { level: "watch", source: "m6", page: "24" },
  age_over_40: { level: "watch", source: "m6", page: "24" },
  newborn_very_low_weight: { level: "refer_now", source: "m6", page: "48–49" },
  newborn_low_weight: { level: "watch", source: "m6", page: "48–49" },
  newborn_fever: { level: "refer", source: "m6", page: "60" },
  newborn_cold: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_feeding: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_limp: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_weak_cry: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_chest: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_cord: { level: "refer_now", source: "m6", page: "70–71" },
  newborn_yellow: { level: "refer", source: "m6", page: "70–71" },
  mother_heavy_bleeding: { level: "refer_now", source: "m6", page: "39" },
  adult_high_bp: { level: "refer", source: "ncd", page: "28" },
  high_sugar: { level: "refer", source: "ncd", page: "36" },
};

export interface RuleHit {
  id: RuleId;
  level: ReferralLevel;
  /** The reading or the words that were said. */
  evidence: string;
}

const ORDER: ReferralLevel[] = ["refer_now", "refer", "watch"];
const hit = (id: RuleId, evidence: string): RuleHit => ({ id, level: RULES[id].level, evidence });
const sorted = (hits: RuleHit[]) => [...hits].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));

export const topLevel = (hits: RuleHit[]): ReferralLevel | null => sorted(hits)[0]?.level ?? null;
/** Only these ask for a referral; "watch" is something to tell the ANM. */
export const needsReferral = (hits: RuleHit[]): boolean => hits.some((h) => h.level !== "watch");

export function screenPregnancy(input: {
  hemoglobin?: unknown;
  bloodPressure?: unknown;
  age?: number;
  text?: string;
}): RuleHit[] {
  const hits: RuleHit[] = presentSigns(input.text ?? "").map((s) => hit(`sign_${s.id}`, s.phrase));
  const bp = implausible("blood_pressure", input.bloodPressure) ? null : parseBp(input.bloodPressure);
  if (bp && (bp.upper >= 140 || bp.lower >= 90)) hits.push(hit("high_bp", `${bp.upper}/${bp.lower}`));
  const hb = input.hemoglobin;
  if (typeof hb === "number" && !implausible("hemoglobin", hb)) {
    if (hb < 7) hits.push(hit("severe_anaemia", `${hb} g/dL`));
    else if (hb < 11) hits.push(hit("anaemia", `${hb} g/dL`));
  }
  if (input.age !== undefined && input.age < 19) hits.push(hit("age_under_19", String(input.age)));
  if (input.age !== undefined && input.age > 40) hits.push(hit("age_over_40", String(input.age)));
  return sorted(hits);
}

const UNSETTLED = new Set(["needs_check", "missing", "not_recorded"]);

/** A visit, live or saved. Values that still need a check are left out. */
export function screenVisit(
  values: VisitValues,
  meta: Partial<Record<FieldKey, FieldMeta>>,
  text: string,
  refDate: string
): RuleHit[] {
  const settled = (key: FieldKey) => (UNSETTLED.has(meta[key]?.status ?? "extracted") ? undefined : values[key]);
  return screenPregnancy({
    hemoglobin: settled("hemoglobin"),
    bloodPressure: settled("blood_pressure"),
    age: readPregnancyDetails(text, refDate).age,
    text,
  });
}

export const screenRecord = (r: VisitRecord): RuleHit[] =>
  screenVisit(r.values ?? {}, r.meta ?? {}, r.raw_narration ?? "", r.values?.visit_date ?? r.created_at.slice(0, 10));

/** Newborn, child, illness and NCD forms. `fields` hold only settled answers. */
export function screenForm(module: ActivityModule, fields: Record<string, unknown>): RuleHit[] {
  const hits: RuleHit[] = [];
  const num = (key: string) => (typeof fields[key] === "number" ? (fields[key] as number) : undefined);
  const yes = (key: string, id: RuleId, evidence: string) => fields[key] === true && hits.push(hit(id, evidence));

  if (module === "hbnc_hbyc") {
    const weight = num("weight_kg");
    if (weight !== undefined && weight < 1.8) hits.push(hit("newborn_very_low_weight", `${weight} kg`));
    else if (weight !== undefined && weight < 2.5) hits.push(hit("newborn_low_weight", `${weight} kg`));
    const temp = num("temperature_f");
    if (temp !== undefined && temp > 99) hits.push(hit("newborn_fever", `${temp} °F`));
    if (temp !== undefined && temp < 95.9) hits.push(hit("newborn_cold", `${temp} °F`));
    if (fields.feeding_well === false) hits.push(hit("newborn_feeding", ""));
    yes("limbs_limp", "newborn_limp", "");
    yes("cry_weak", "newborn_weak_cry", "");
    yes("chest_indrawing", "newborn_chest", "");
    yes("cord_pus", "newborn_cord", "");
    yes("yellow", "newborn_yellow", "");
    const pads = num("mother_bleeding_pads");
    if (pads !== undefined && pads > 5) hits.push(hit("mother_heavy_bleeding", String(pads)));
  }
  if (module === "ncd_cbac" || module === "general") {
    const bp = parseBp(fields.blood_pressure);
    if (bp && (bp.upper >= 140 || bp.lower >= 90)) hits.push(hit("adult_high_bp", `${bp.upper}/${bp.lower}`));
    const sugar = num("blood_sugar");
    if (sugar !== undefined && sugar > 140) hits.push(hit("high_sugar", `${sugar} mg/dL`));
  }
  return sorted(hits);
}

/* ── Who to see first ───────────────────────────────────────────────────── */

export interface Priority {
  level: "refer_now" | "refer";
  hits: RuleHit[];
  date: string;
  /** Referral made, but nobody has confirmed yet that the person was seen. */
  referred: boolean;
}

const recordDate = (r: VisitRecord) => r.values?.visit_date ?? r.visit_date ?? r.created_at.slice(0, 10);

/** What a later visit settles: a new reading replaces the old one, a new visit replaces signs. */
function settledBy(id: RuleId, r: VisitRecord): boolean {
  const measured = (key: FieldKey) => r.values?.[key] !== undefined && !UNSETTLED.has(r.meta?.[key]?.status ?? "extracted");
  if (id === "high_bp") return measured("blood_pressure");
  if (id === "severe_anaemia") return measured("hemoglobin");
  return true;
}

/**
 * Households past a referral limit. It ends when a referral from that day or later is confirmed as
 * attended, or when a later visit settles it. A visit where BP was not taken does not settle a high BP.
 */
export function householdPriorities(input: {
  records: VisitRecord[];
  activities: UniversalActivity[];
  referrals: ReferralRecord[];
}): Map<string, Priority> {
  const open = new Map<string, Array<{ hit: RuleHit; date: string }>>();
  const add = (householdId: string, date: string, hits: RuleHit[]) => {
    const referrals = input.referrals.filter((r) => r.household_id === householdId && r.referral_date >= date && r.flags?.length);
    if (referrals.some((r) => r.status === "attended" || r.status === "closed")) return;
    const mine = hits.filter((h) => h.level !== "watch").map((h) => ({ hit: h, date }));
    if (mine.length) open.set(householdId, [...(open.get(householdId) ?? []), ...mine]);
  };

  [...input.records]
    .filter((r) => r.household_id && r.confirmed !== false)
    .sort((a, b) => `${recordDate(a)}|${a.created_at}`.localeCompare(`${recordDate(b)}|${b.created_at}`))
    .forEach((r) => {
      const id = r.household_id!;
      const left = (open.get(id) ?? []).filter((o) => !settledBy(o.hit.id, r));
      open.set(id, left);
      add(id, recordDate(r), screenRecord(r));
    });

  const latestForm = new Map<string, UniversalActivity>();
  for (const a of input.activities) {
    if (!a.confirmed) continue;
    const key = `${a.household_id}|${a.subtype}|${a.member_name ?? ""}`;
    const seen = latestForm.get(key);
    if (!seen || `${a.occurred_at}|${a.created_at}` > `${seen.occurred_at}|${seen.created_at}`) latestForm.set(key, a);
  }
  Array.from(latestForm.values()).forEach((a) => add(a.household_id, a.occurred_at, screenForm(a.module, a.fields)));

  const out = new Map<string, Priority>();
  open.forEach((list, id) => {
    if (list.length === 0) return;
    const hits = sorted(list.map((o) => o.hit));
    const date = list.map((o) => o.date).sort()[0];
    const referred = input.referrals.some((r) => r.household_id === id && r.referral_date >= date && r.flags?.length);
    out.set(id, { level: hits[0].level as Priority["level"], hits, date, referred });
  });
  return out;
}
