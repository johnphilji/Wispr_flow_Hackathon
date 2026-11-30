/**
 * demo-seed.ts – Seeds illustrative demo households, visits, and follow-ups
 * into localStorage on first launch when storage is empty.
 * Every seeded item is explicitly tagged (is_demo: true / input_mode: "simulated").
 */

import { HOUSEHOLDS_STORAGE_KEY } from "./households";
import { RECORDS_STORAGE_KEY } from "./storage";
import { FOLLOWUPS_STORAGE_KEY } from "./followups";
import { addDaysISO, todayISO } from "./dates";
import type { FollowUpAction, HouseholdProfile, VisitRecord } from "./types";

export const DEMO_SEEDED_KEY = "asha.demo_seeded.v1";

export function seedDemoDataIfNeeded(): void {
  if (typeof window === "undefined") return;

  try {
    if (localStorage.getItem(DEMO_SEEDED_KEY) === "1") return;

    const existingRecords = localStorage.getItem(RECORDS_STORAGE_KEY);
    const existingHouseholds = localStorage.getItem(HOUSEHOLDS_STORAGE_KEY);
    if (
      (existingRecords && existingRecords !== "[]") ||
      (existingHouseholds && existingHouseholds !== "[]")
    ) {
      localStorage.setItem(DEMO_SEEDED_KEY, "1");
      return;
    }

    const today = todayISO();
    const yesterday = addDaysISO(today, -1);
    const threeDaysAgo = addDaysISO(today, -3);
    const tomorrow = addDaysISO(today, 1);
    const nextWeek = addDaysISO(today, 7);
    const nowIso = new Date().toISOString();

    const households: HouseholdProfile[] = [
      {
        id: "demo-hh-1",
        name: "Sunita Sharma",
        normalized_name: "sunita sharma",
        village: "Rampur",
        is_demo: true,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: "demo-hh-2",
        name: "Kamla Devi",
        normalized_name: "kamla devi",
        village: "Kishanpur",
        is_demo: true,
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: "demo-hh-3",
        name: "Pooja Verma",
        normalized_name: "pooja verma",
        village: "Rampur",
        is_demo: true,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ];

    const records: VisitRecord[] = [
      {
        id: "demo-rec-1",
        created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date(Date.now() - 86400000).toISOString(),
        input_mode: "simulated",
        lang: "hi",
        household_id: "demo-hh-1",
        beneficiary_name: "Sunita Sharma",
        visit_date: yesterday,
        pregnancy_month: 8,
        next_visit_date: today,
        raw_narration:
          "Sunita Sharma ke ghar gayi, aathva mahina chal raha hai, wajan 56 kilo hai, iron ki goli di hai.",
        confirmed: true,
        values: {
          woman_name: "Sunita Sharma",
          visit_date: yesterday,
          pregnancy_month: 8,
          weight_kg: 56,
          iron_given: true,
          hemoglobin: 10.8,
          next_visit: today,
        },
        meta: {
          woman_name: { status: "confirmed", source_phrase: "Sunita Sharma" },
          visit_date: { status: "confirmed", source_phrase: "kal" },
          pregnancy_month: { status: "confirmed", source_phrase: "aathva mahina" },
          weight_kg: { status: "confirmed", source_phrase: "56 kilo" },
          iron_given: { status: "confirmed", source_phrase: "iron ki goli di hai" },
          hemoglobin: { status: "confirmed", source_phrase: "10.8" },
          next_visit: { status: "confirmed", source_phrase: "aaj" },
          blood_pressure: { status: "not_recorded" },
        },
      },
      {
        id: "demo-rec-2",
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        updated_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        input_mode: "simulated",
        lang: "hi",
        household_id: "demo-hh-2",
        beneficiary_name: "Kamla Devi",
        visit_date: threeDaysAgo,
        pregnancy_month: 6,
        next_visit_date: tomorrow,
        raw_narration:
          "Kamla Devi se mili, chhatha mahina, wajan 51 kilo, iron ki goli baaki hai.",
        confirmed: true,
        values: {
          woman_name: "Kamla Devi",
          visit_date: threeDaysAgo,
          pregnancy_month: 6,
          weight_kg: 51,
          iron_given: false,
          hemoglobin: "not_recorded",
          next_visit: tomorrow,
        },
        meta: {
          woman_name: { status: "confirmed", source_phrase: "Kamla Devi" },
          visit_date: { status: "confirmed" },
          pregnancy_month: { status: "confirmed", source_phrase: "chhatha mahina" },
          weight_kg: { status: "confirmed", source_phrase: "51 kilo" },
          iron_given: { status: "confirmed", source_phrase: "iron ki goli baaki" },
          hemoglobin: { status: "not_recorded" },
          next_visit: { status: "confirmed" },
          blood_pressure: { status: "not_recorded" },
        },
      },
      {
        id: "demo-rec-3",
        created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        updated_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        input_mode: "simulated",
        lang: "en",
        household_id: "demo-hh-3",
        beneficiary_name: "Pooja Verma",
        visit_date: addDaysISO(today, -5),
        pregnancy_month: 5,
        next_visit_date: nextWeek,
        raw_narration:
          "Visited Pooja Verma, fifth month of pregnancy, weight 53 kg, iron tablets given.",
        confirmed: true,
        values: {
          woman_name: "Pooja Verma",
          visit_date: addDaysISO(today, -5),
          pregnancy_month: 5,
          weight_kg: 53,
          iron_given: true,
          hemoglobin: 11.2,
          next_visit: nextWeek,
        },
        meta: {
          woman_name: { status: "confirmed", source_phrase: "Pooja Verma" },
          visit_date: { status: "confirmed" },
          pregnancy_month: { status: "confirmed", source_phrase: "fifth month" },
          weight_kg: { status: "confirmed", source_phrase: "53 kg" },
          iron_given: { status: "confirmed", source_phrase: "iron tablets given" },
          hemoglobin: { status: "confirmed" },
          next_visit: { status: "confirmed" },
          blood_pressure: { status: "not_recorded" },
        },
      },
    ];

    const followUps: FollowUpAction[] = [
      {
        id: "demo-fu-1",
        household_id: "demo-hh-1",
        visit_id: "demo-rec-1",
        title: "Pregnancy check-up & BP",
        due_date: today,
        status: "pending",
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: "demo-fu-2",
        household_id: "demo-hh-2",
        visit_id: "demo-rec-2",
        title: "Deliver iron tablets",
        due_date: tomorrow,
        status: "pending",
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id: "demo-fu-3",
        household_id: "demo-hh-3",
        visit_id: "demo-rec-3",
        title: "Routine weight & Hb check",
        due_date: nextWeek,
        status: "pending",
        created_at: nowIso,
        updated_at: nowIso,
      },
    ];

    localStorage.setItem(HOUSEHOLDS_STORAGE_KEY, JSON.stringify(households));
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
    localStorage.setItem(FOLLOWUPS_STORAGE_KEY, JSON.stringify(followUps));
    localStorage.setItem(DEMO_SEEDED_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

