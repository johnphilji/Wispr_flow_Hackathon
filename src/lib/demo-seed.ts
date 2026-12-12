/**
 * demo-seed.ts – Seeds illustrative demo households, visits, and follow-ups
 * into the local store on first launch when storage is empty.
 * Every seeded item is explicitly tagged (is_demo: true / input_mode: "simulated").
 */

import { listHouseholds } from "./households";
import { listRecords } from "./storage";
import { listFollowUps } from "./followups";
import { transact, writeAll, writeCompanionAll } from "./db/localStore";
import { listMembers } from "./members";
import { listActivities } from "./activities";
import { listReferrals } from "./referrals";
import { listCommunityEvents } from "./community";
import { listWorkEntries } from "./worklog";
import { addDaysISO, todayISO } from "./dates";
import type {
  AshaWorkEntry,
  CommunityEventRecord,
  FollowUpAction,
  HouseholdProfile,
  MemberProfile,
  ReferralRecord,
  UniversalActivity,
  VisitRecord,
} from "./types";

export const DEMO_SEEDED_KEY = "asha.demo_seeded.v1";

interface DemoData {
  households: HouseholdProfile[];
  records: VisitRecord[];
  followUps: FollowUpAction[];
  members: MemberProfile[];
  activities: UniversalActivity[];
  referrals: ReferralRecord[];
  community: CommunityEventRecord[];
  worklog: AshaWorkEntry[];
}

function buildDemoData(): DemoData {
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
      household_code: "RMP-014",
      head_name: "Ramesh Sharma",
      address: "East Ward, near Primary School",
      consent_given: true,
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-hh-2",
      name: "Kamla Devi",
      normalized_name: "kamla devi",
      village: "Kishanpur",
      household_code: "KSP-008",
      head_name: "Mohan Lal",
      address: "Main Road, Kishanpur",
      consent_given: true,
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
    {
      id: "demo-hh-4",
      name: "Kavita Yadav",
      normalized_name: "kavita yadav",
      village: "Rampur",
      household_code: "RMP-021",
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-hh-5",
      name: "Meena Patil",
      normalized_name: "meena patil",
      village: "Kishanpur",
      household_code: "KSP-012",
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const monthAgo = addDaysISO(today, -29);
  const monthAgoIso = new Date(Date.now() - 29 * 86400000).toISOString();

  const records: VisitRecord[] = [
    {
      id: "demo-rec-0",
      created_at: monthAgoIso,
      updated_at: monthAgoIso,
      input_mode: "simulated",
      lang: "hi",
      household_id: "demo-hh-1",
      beneficiary_name: "Sunita Sharma",
      visit_date: monthAgo,
      pregnancy_month: 7,
      next_visit_date: yesterday,
      raw_narration:
        "Sunita Sharma ke ghar gayi, saatva mahina, wajan 54 kilo, iron ki goli nahi di.",
      confirmed: true,
      values: {
        woman_name: "Sunita Sharma",
        visit_date: monthAgo,
        pregnancy_month: 7,
        weight_kg: 54,
        iron_given: false,
        hemoglobin: "not_recorded",
        next_visit: yesterday,
      },
      meta: {
        woman_name: { status: "confirmed", source_phrase: "Sunita Sharma" },
        visit_date: { status: "confirmed" },
        pregnancy_month: { status: "confirmed", source_phrase: "saatva mahina" },
        weight_kg: { status: "confirmed", source_phrase: "54 kilo" },
        iron_given: { status: "confirmed", source_phrase: "iron ki goli nahi di" },
        hemoglobin: { status: "not_recorded" },
        next_visit: { status: "confirmed" },
        blood_pressure: { status: "not_recorded" },
      },
    },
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
        "Kamla Devi se mili, chhatha mahina, wajan 51 kilo, BP 146 by 94, iron ki goli baaki hai.",
      confirmed: true,
      values: {
        woman_name: "Kamla Devi",
        visit_date: threeDaysAgo,
        pregnancy_month: 6,
        weight_kg: 51,
        iron_given: false,
        hemoglobin: "not_recorded",
        next_visit: tomorrow,
        blood_pressure: "146/94",
      },
      meta: {
        woman_name: { status: "confirmed", source_phrase: "Kamla Devi" },
        visit_date: { status: "confirmed" },
        pregnancy_month: { status: "confirmed", source_phrase: "chhatha mahina" },
        weight_kg: { status: "confirmed", source_phrase: "51 kilo" },
        iron_given: { status: "confirmed", source_phrase: "iron ki goli baaki" },
        hemoglobin: { status: "not_recorded" },
        next_visit: { status: "confirmed" },
        blood_pressure: { status: "confirmed", source_phrase: "BP 146 by 94" },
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
    {
      id: "demo-fu-4",
      household_id: "demo-hh-4",
      title: "HBNC day 3",
      kind: "hbnc",
      hbnc_day: 3,
      due_date: today,
      status: "pending",
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-fu-5",
      household_id: "demo-hh-5",
      title: "Child vaccine, 9 months (check MCP card)",
      due_date: addDaysISO(today, 4),
      status: "pending",
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const members: MemberProfile[] = [
    {
      id: "demo-mem-1",
      household_id: "demo-hh-1",
      name: "Sunita Sharma",
      age: 25,
      sex: "F",
      relation: "Self / Expectant mother",
      programme_tags: ["maternal"],
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-mem-2",
      household_id: "demo-hh-1",
      name: "Ramesh Sharma",
      age: 34,
      sex: "M",
      relation: "Husband / Head",
      programme_tags: ["ncd_cbac"],
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-mem-3",
      household_id: "demo-hh-2",
      name: "Aarav (Child)",
      age: 1,
      sex: "M",
      relation: "Son",
      programme_tags: ["immunisation", "hbnc_hbyc"],
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const activities: UniversalActivity[] = [
    {
      id: "demo-act-1",
      module: "ncd_cbac",
      subtype: "cbac_checklist",
      household_id: "demo-hh-1",
      member_id: "demo-mem-2",
      member_name: "Ramesh Sharma",
      occurred_at: yesterday,
      input_mode: "simulated",
      fields: { age_over_30: true, physical_inactivity: true, hwc_mobilised: true },
      notes: "Synthetic demo CBAC checklist logged for AAM screening.",
      confirmed: true,
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: "demo-act-2",
      module: "immunisation",
      subtype: "due_reminder",
      household_id: "demo-hh-2",
      member_id: "demo-mem-3",
      member_name: "Aarav (Child)",
      occurred_at: today,
      input_mode: "simulated",
      fields: { milestone_ref: "9-12 months (per MCP card)", session_mobilised: true },
      follow_up_required: true,
      follow_up_date: tomorrow,
      confirmed: true,
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const referrals: ReferralRecord[] = [
    {
      id: "demo-ref-1",
      household_id: "demo-hh-2",
      member_id: "demo-mem-3",
      person_name: "Kamla Devi",
      module: "maternal",
      reason: "Routine ANC / Hb check at SHC-AAM (synthetic demo)",
      referral_date: yesterday,
      facility: "SHC-AAM Kishanpur",
      referring_worker: "Demo ASHA Worker",
      urgency: "routine",
      transport_needed: false,
      escort_needed: false,
      status: "visit_pending",
      follow_up_date: tomorrow,
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const community: CommunityEventRecord[] = [
    {
      id: "demo-com-1",
      kind: "vhsnd",
      title: "Rampur Anganwadi VHSND Session (Demo)",
      date: tomorrow,
      location: "AWC Rampur Centre-1",
      attendance_count: 14,
      beneficiaries_reached: "Pregnant women & children for ANM session",
      issues_identified: ["Clean water container near AWC entry"],
      action_items: [
        {
          id: "demo-act-item-1",
          text: "Coordinate handwashing water refill with AWW before session",
          responsible: "ASHA & AWW",
          due_date: tomorrow,
          done: false,
        },
      ],
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const worklog: AshaWorkEntry[] = [
    {
      id: "demo-wrk-1",
      kind: "diary",
      date: yesterday,
      title: "Morning household mobilisation & due list update (Demo)",
      programme: "Routine Fieldwork",
      notes: "Synthetic demo diary entry.",
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  return { households, records, followUps, members, activities, referrals, community, worklog };
}

const isDemoHousehold = (id?: string) => !!id && id.startsWith("demo-hh-");

/** Visits the worker added to demo households; a reset removes these. */
export function countAddedDemoVisits(): number {
  return listRecords().filter(
    (r) => isDemoHousehold(r.household_id) && !r.id.startsWith("demo-rec-")
  ).length;
}

/**
 * Put the demo households back to their starting state. Everything belonging to other
 * households is kept. All or nothing: rejects with the old data intact.
 */
export function resetDemoData(): Promise<void> {
  const demo = buildDemoData();
  // Also what was made during a demo, such as a referral: the next run must start clean.
  const ofDemo = (x: { id: string; household_id: string }) => x.id.startsWith("demo-") || isDemoHousehold(x.household_id);
  return transact(() => {
    const records = listRecords().filter((r) => !isDemoHousehold(r.household_id));
    const followUps = listFollowUps().filter((f) => !isDemoHousehold(f.household_id));
    const households = listHouseholds().filter((h) => !isDemoHousehold(h.id));
    writeAll("household", [...households, ...demo.households]);
    writeAll("visit", [...records, ...demo.records]);
    writeAll("followup", [...followUps, ...demo.followUps]);

    writeCompanionAll("member", [...listMembers().filter((m) => !m.id.startsWith("demo-")), ...demo.members]);
    writeCompanionAll("activity", [...listActivities().filter((a) => !ofDemo(a)), ...demo.activities]);
    writeCompanionAll("referral", [...listReferrals().filter((r) => !ofDemo(r)), ...demo.referrals]);
    writeCompanionAll("community", [...listCommunityEvents().filter((c) => !c.id.startsWith("demo-")), ...demo.community]);
    writeCompanionAll("worklog", [...listWorkEntries().filter((w) => !w.id.startsWith("demo-")), ...demo.worklog]);

    localStorage.setItem(DEMO_SEEDED_KEY, "1");
  });
}

export function seedDemoDataIfNeeded(): void {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(DEMO_SEEDED_KEY) === "1") return;
    localStorage.setItem(DEMO_SEEDED_KEY, "1");
    if (listRecords().length > 0 || listHouseholds().length > 0) return;
    const demo = buildDemoData();
    transact(() => {
      writeAll("household", demo.households);
      writeAll("visit", demo.records);
      writeAll("followup", demo.followUps);
      writeCompanionAll("member", demo.members);
      writeCompanionAll("activity", demo.activities);
      writeCompanionAll("referral", demo.referrals);
      writeCompanionAll("community", demo.community);
      writeCompanionAll("worklog", demo.worklog);
    }).catch(() => localStorage.removeItem(DEMO_SEEDED_KEY));
  } catch {
    // Ignore storage errors
  }
}
