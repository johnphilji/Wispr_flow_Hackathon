/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from "vitest";
import { createHousehold, listHouseholds } from "../households";
import { createMember, findMemberByName, listMembers } from "../members";
import { listActivities, recordActivity } from "../activities";
import { createReferral, displayReferralReason, listReferrals, updateReferralStatus } from "../referrals";
import { createCommunityEvent, toggleCommunityActionItem } from "../community";
import { buildMonthlyWorkSummary, createWorkEntry, updateWorkClaimStatus } from "../worklog";
import { buildHbycSchedule } from "../programmes";
import { getPendingFollowUps } from "../followups";
import { createBackup, parseBackup, restoreBackup } from "../backup";
import { parseGuideCommand } from "../guide/commands";
import { closeLocalStoreForTests } from "../db/localStore";

describe("ASHA Saathi Work Companion Modules", () => {
  beforeEach(async () => {
    await closeLocalStoreForTests();
    localStorage.clear();
  });

  it("registers a household with demographic details and multiple family members", () => {
    const hh = createHousehold("Meena Devi", "Nandpur", false, {
      household_code: "NDP-102",
      head_name: "Harish Kumar",
      address: "Near Handpump",
      vulnerability_notes: "Elderly support needed",
      consent_given: true,
    });
    expect(listHouseholds()).toHaveLength(1);
    expect(hh.household_code).toBe("NDP-102");

    createMember({ household_id: hh.id, name: "Meena Devi", age: 26, sex: "F", programme_tags: ["maternal"] });
    createMember({ household_id: hh.id, name: "Harish Kumar", age: 62, sex: "M", programme_tags: ["ncd_cbac"] });
    const members = listMembers(hh.id);
    expect(members).toHaveLength(2);
    expect(findMemberByName(hh.id, "harish")?.age).toBe(62);
  });

  it("records activities through the universal engine with continuity links and follow-ups", () => {
    const hh = createHousehold("Savita Bai", "Rampur");
    expect(() =>
      recordActivity({
        module: "communicable",
        subtype: "tb_support",
        household_id: hh.id,
        occurred_at: "2026-12-01",
        input_mode: "typed",
        fields: { dots_adherence: true },
        confirmed: false,
      })
    ).toThrow(/confirmed/);

    const first = recordActivity({
      module: "communicable",
      subtype: "tb_support",
      household_id: hh.id,
      member_name: "Savita Bai",
      occurred_at: "2026-12-01",
      input_mode: "microphone",
      fields: { dots_adherence: true },
      follow_up_required: true,
      follow_up_date: "2026-12-08",
      confirmed: true,
    });

    const second = recordActivity({
      module: "communicable",
      subtype: "tb_support",
      household_id: hh.id,
      member_name: "Savita Bai",
      occurred_at: "2026-12-08",
      input_mode: "typed",
      fields: { dots_adherence: true },
      confirmed: true,
    });

    expect(second.previous_activity_id).toBe(first.id);
    expect(listActivities({ module: "communicable" })).toHaveLength(2);
    expect(getPendingFollowUps(hh.id)).toHaveLength(1);
  });

  it("masks confidential GBV & family planning details by default", () => {
    const hh = createHousehold("Rekha", "Kishanpur");
    const act = recordActivity({
      module: "adolescent_social",
      subtype: "gbv_safe_referral",
      household_id: hh.id,
      occurred_at: "2026-12-10",
      input_mode: "typed",
      fields: { osc_linked: true },
      notes: "Sensitive private safety concern",
      follow_up_required: true,
      confirmed: true,
    });
    expect(act.private_sensitive).toBe(true);
    const fu = getPendingFollowUps(hh.id)[0];
    expect(fu.title).toBe("Confidential support visit");
  });

  it("tracks universal referrals and refuses marking attended without confirmation", () => {
    const hh = createHousehold("Anita", "Rampur");
    const ref = createReferral({
      household_id: hh.id,
      person_name: "Anita",
      module: "family_planning",
      reason: "Private IUCD counselling referral",
      referral_date: "2026-12-10",
      facility: "CHC Rampur",
      referring_worker: "ASHA",
      transport_needed: true,
    });
    expect(displayReferralReason(ref, false)).toBe("Confidential support visit");
    expect(displayReferralReason(ref, true)).toBe("Private IUCD counselling referral");

    expect(() =>
      updateReferralStatus(ref.id, "attended", { attendance_confirmed: false })
    ).toThrow(/Attendance confirmation is required/);

    const updated = updateReferralStatus(ref.id, "attended", {
      attendance_confirmed: true,
      outcome_notes: "Seen by ANM at CHC",
    });
    expect(updated?.status).toBe("attended");
    expect(listReferrals({ householdId: hh.id })[0].attendance_confirmed).toBe(true);
  });

  it("computes HBYC schedule, toggles community action items, and summarises worklog/backup", async () => {
    const hbyc = buildHbycSchedule("2026-01-01");
    expect(hbyc.map((x) => x.month)).toEqual([3, 6, 9, 12, 15]);

    const ev = createCommunityEvent({
      kind: "vhsnc",
      title: "Monthly VHSNC Meeting",
      date: "2026-12-10",
      location: "Panchayat Bhawan",
      attendance_count: 12,
      action_items: [{ text: "Clean handpump area", responsible: "ASHA", done: false }],
    });
    const toggled = toggleCommunityActionItem(ev.id, ev.action_items![0].id);
    expect(toggled?.action_items?.[0].done).toBe(true);

    const w = createWorkEntry({
      kind: "incentive",
      date: "2026-12-10",
      title: "HBNC full series",
      incentive_amount_inr: 250,
      claim_status: "submitted",
    });
    updateWorkClaimStatus(w.id, "paid");
    const summary = buildMonthlyWorkSummary("2026-12");
    expect(summary.paidInr).toBe(250);

    const backup = createBackup();
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      await restoreBackup(parsed.backup, "replace");
      expect(buildMonthlyWorkSummary("2026-12").paidInr).toBe(250);
    }
  });

  it("parses expanded global voice commands cleanly across new companion screens", () => {
    expect(parseGuideCommand("Aaj immunisation session hai kya?")).toEqual({
      kind: "page",
      page: "programmes",
      query: "tab=immunisation",
    });
    expect(parseGuideCommand("TB follow-ups dikhao")).toEqual({
      kind: "page",
      page: "programmes",
      query: "tab=communicable",
    });
    expect(parseGuideCommand("Aaj ki community activities dikhao")).toEqual({
      kind: "page",
      page: "community",
    });
    expect(parseGuideCommand("Ek referral record karna hai")).toEqual({
      kind: "page",
      page: "referrals",
      query: "new=1",
    });
    expect(parseGuideCommand("ASHA diary dikhao")).toEqual({
      kind: "page",
      page: "worklog",
    });
  });
});
