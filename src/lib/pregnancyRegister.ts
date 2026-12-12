/**
 * pregnancyRegister.ts – Confirmed pregnancy visits as rows a worker can copy into the paper
 * register or a government app by hand. The app sends nothing to RCH or ANMOL.
 */

import { readPregnancyDetails } from "./clinical/pregnancy";
import { reasonText } from "./clinical/copy";
import { needsReferral, screenRecord } from "./clinical/referralRules";
import { formatDisplayDate } from "./dates";
import type { AppLang } from "./lang";
import type { FieldKey, HouseholdProfile, ReferralRecord, VisitRecord } from "./types";

export interface PregnancyRow {
  id: string;
  householdCode: string;
  name: string;
  village: string;
  age: string;
  lmp: string;
  edd: string;
  visitDate: string;
  stage: string;
  weight: string;
  bp: string;
  hb: string;
  iron: "yes" | "no" | "";
  signs: string;
  referral: string;
  nextVisit: string;
  urgent: boolean;
  demo: boolean;
}

export function pregnancyRows(
  records: VisitRecord[],
  households: HouseholdProfile[],
  referrals: ReferralRecord[],
  lang: AppLang
): PregnancyRow[] {
  const byId = new Map(households.map((h) => [h.id, h]));
  return records
    .filter((r) => r.confirmed !== false)
    .map((r) => {
      const h = r.household_id ? byId.get(r.household_id) : undefined;
      const date = r.values?.visit_date ?? r.visit_date ?? r.created_at.slice(0, 10);
      const d = readPregnancyDetails(r.raw_narration ?? "", date);
      // A value somebody still has to check must not be copied as if it were right.
      const v = (key: FieldKey) => {
        const value = r.values?.[key];
        return value === undefined || value === "not_recorded" || r.meta?.[key]?.status === "needs_check" ? "" : String(value);
      };
      const hits = screenRecord(r);
      const referral = referrals.find((x) => x.household_id === r.household_id && x.flags?.length && x.referral_date >= date);
      const month = v("pregnancy_month");
      const iron = r.values?.iron_given;
      return {
        id: r.id,
        householdCode: h?.household_code ?? "",
        name: r.values?.woman_name ?? r.beneficiary_name ?? "",
        village: h?.village ?? r.village ?? "",
        age: d.age === undefined ? "" : String(d.age),
        lmp: d.lmp ? formatDisplayDate(d.lmp) : "",
        edd: d.edd ? formatDisplayDate(d.edd) : "",
        visitDate: formatDisplayDate(date),
        stage: d.weeks !== undefined ? `${d.weeks} wk` : month ? `${month} mo` : "",
        weight: v("weight_kg"),
        bp: v("blood_pressure"),
        hb: v("hemoglobin"),
        iron: iron === true ? ("yes" as const) : iron === false ? ("no" as const) : ("" as const),
        signs: hits.filter((x) => x.level !== "watch").map((x) => reasonText(x, lang)).join("; "),
        referral: referral && needsReferral(hits) ? `${referral.facility} (${formatDisplayDate(referral.referral_date)})` : "",
        nextVisit: r.values?.next_visit ? formatDisplayDate(r.values.next_visit) : "",
        urgent: hits.some((x) => x.level === "refer_now"),
        demo: r.input_mode === "simulated" || h?.is_demo === true,
      };
    });
}

/** Quotes everything, and stops a cell from being run as a formula when the file is opened. */
export function toCsv(header: string[], rows: string[][]): string {
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
