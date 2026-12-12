/** slip.ts – Builds, saves and writes out a referral. Nothing is created before the worker agrees. */

import { createFollowUp } from "../followups";
import { addDaysISO, formatDisplayDate, todayISO } from "../dates";
import { companionSaved, transact } from "../db/localStore";
import type { AppLang } from "../lang";
import { createReferral, listReferrals } from "../referrals";
import type { ActivityModule, HouseholdProfile, ReferralReading, ReferralRecord, VisitValues } from "../types";
import { getWorker, type WorkerDetails } from "../worker";
import { readPregnancyDetails } from "./pregnancy";
import { levelLabel, readingLabel, reasonText, safetyCopy, sourceLine } from "./copy";
import { needsReferral, topLevel, type RuleHit } from "./referralRules";

export interface ReferralSubject {
  household: HouseholdProfile | null;
  personName: string;
  module: ActivityModule;
  readings: ReferralReading[];
  hits: RuleHit[];
  simulated: boolean;
}

export function visitReadings(values: VisitValues, hidden: (key: keyof VisitValues) => boolean, text: string, refDate: string): ReferralReading[] {
  const d = readPregnancyDetails(text, refDate);
  const shown = <K extends keyof VisitValues>(key: K) => (hidden(key) ? undefined : values[key]);
  const out: Array<ReferralReading | null> = [
    d.age !== undefined ? { key: "age", value: String(d.age) } : null,
    d.weeks !== undefined
      ? { key: "weeks", value: String(d.weeks) }
      : shown("pregnancy_month") !== undefined
      ? { key: "month", value: String(shown("pregnancy_month")) }
      : null,
    d.edd ? { key: "edd", value: formatDisplayDate(d.edd) } : null,
    shown("weight_kg") !== undefined ? { key: "weight", value: `${shown("weight_kg")} kg` } : null,
    shown("blood_pressure") ? { key: "bp", value: String(shown("blood_pressure")) } : null,
    typeof shown("hemoglobin") === "number" ? { key: "hb", value: `${shown("hemoglobin")} g/dL` } : null,
  ];
  return out.filter((r): r is ReferralReading => r !== null);
}

export function formReadings(fields: Record<string, unknown>): ReferralReading[] {
  const out: ReferralReading[] = [];
  const add = (key: ReferralReading["key"], value: unknown, unit = "") =>
    (typeof value === "number" || (typeof value === "string" && /^\d/.test(value))) && out.push({ key, value: `${value}${unit}` });
  add("age", fields.age_years);
  add("weight", fields.weight_kg, " kg");
  add("temperature", fields.temperature_f, " °F");
  add("bp", fields.blood_pressure);
  add("sugar", fields.blood_sugar, " mg/dL");
  return out;
}

/** The referral made today that already covers every reason on screen. */
export function coveringReferral(householdId: string | undefined, personName: string, hits: RuleHit[]): ReferralRecord | null {
  if (!householdId) return null;
  const today = todayISO();
  const needed = hits.filter((h) => h.level !== "watch").map((h) => h.id);
  return (
    listReferrals({ householdId }).find(
      (r) =>
        r.referral_date === today &&
        r.person_name === personName.trim() &&
        needed.every((id) => r.flags?.some((f) => f.id === id))
    ) ?? null
  );
}

export async function saveReferral(
  s: ReferralSubject,
  lang: AppLang,
  options: Partial<WorkerDetails> & { transport?: boolean; escort?: boolean } = {}
): Promise<ReferralRecord> {
  const household = s.household;
  if (!household || !needsReferral(s.hits)) throw new Error("Nothing to refer");
  const worker = { ...getWorker(), ...options };
  const demo = s.simulated || household.is_demo === true;
  const saved = await transact(() => {
    const referral = createReferral({
      household_id: household.id,
      person_name: s.personName,
      module: s.module,
      reason: s.hits.map((h) => reasonText(h, lang)).join("; "),
      referral_date: todayISO(),
      facility: worker.facility.trim() || "PHC",
      referring_worker: [worker.name.trim(), worker.id.trim()].filter(Boolean).join(" · "),
      // "Urgent" in this app means advised by ANM or doctor; the book's wording is in `flags`
      urgency: "priority",
      transport_needed: options.transport,
      escort_needed: options.escort,
      follow_up_date: addDaysISO(todayISO(), 1),
      flags: s.hits,
      readings: s.readings,
      is_demo: demo,
    });
    // Closing the loop: tomorrow's list asks whether she was seen.
    // Replayed speech never makes work for a real household.
    if (!s.simulated || household.is_demo) {
      createFollowUp({
        household_id: household.id,
        title: `${safetyCopy(lang).followUp} (${s.personName.trim()})`,
        referral_id: referral.id,
        due_date: addDaysISO(todayISO(), 1),
      });
    }
    return referral;
  });
  await companionSaved();
  return saved;
}

/** Plain text for WhatsApp or SMS, only ever sent by the worker through the phone's share sheet. */
export function slipText(r: ReferralRecord, h: HouseholdProfile | null, lang: AppLang): string {
  const c = safetyCopy(lang);
  const level = topLevel(r.flags ?? []);
  return [
    `*${c.slipTitle}*${level ? ` – ${levelLabel(level, lang)}` : ""}`,
    r.is_demo ? `[${c.demo}]` : "",
    `${c.person}: ${r.person_name}`,
    [h?.household_code && `${c.household}: ${h.household_code}`, h?.village && `${c.village}: ${h.village}`].filter(Boolean).join(", "),
    `${c.date}: ${slipTime(r)}`,
    `${c.facility}: ${r.facility}`,
    "",
    `${c.reasons}:`,
    ...(r.flags?.length ? r.flags.map((f) => `- ${reasonText(f, lang)}`) : [`- ${r.reason}`]),
    ...(r.readings?.length ? ["", `${c.readings}:`, ...r.readings.map((x) => `- ${readingLabel(x.key, lang)}: ${x.value}`)] : []),
    "",
    `ASHA: ${r.referring_worker}`,
    c.decides,
  ]
    .filter((line, i, all) => line !== "" || (i > 0 && all[i - 1] !== ""))
    .join("\n");
}

export function slipTime(r: ReferralRecord): string {
  const at = new Date(r.created_at);
  return `${formatDisplayDate(r.referral_date)}, ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
}

export { sourceLine };
