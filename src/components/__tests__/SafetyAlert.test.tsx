// @vitest-environment jsdom
/** The alert, the referral it makes, the offline switch and the register export, on real local data. */

import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: nav.push }), usePathname: () => "/visit", useSearchParams: () => new URLSearchParams() }));
const voice = vi.hoisted(() => ({ speak: vi.fn() }));
vi.mock("@/lib/speak", async (load) => ({ ...(await load<object>()), speak: voice.speak }));

import { SafetyAlert } from "../SafetyAlert";
import { VillageMode } from "../VillageMode";
import { currentActions } from "@/lib/guide/bus";
import { safetyCopy } from "@/lib/clinical/copy";
import { screenPregnancy } from "@/lib/clinical/referralRules";
import { slipText, type ReferralSubject } from "@/lib/clinical/slip";
import { buildContinuity, getVisitBefore } from "@/lib/continuity";
import { resetDemoData, seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { addDaysISO, todayISO } from "@/lib/dates";
import { priorityItems } from "@/lib/dueList";
import { listFollowUps } from "@/lib/followups";
import { getHousehold, listHouseholds } from "@/lib/households";
import { setLang } from "@/lib/lang";
import { pregnancyRows, toCsv } from "@/lib/pregnancyRegister";
import { listReferrals, updateReferralStatus } from "@/lib/referrals";
import { listRecords } from "@/lib/storage";
import { isVillageMode, setVillageMode } from "@/lib/villageMode";
import { getOnlyDevice, setOnlyDevice } from "@/lib/voice/providers";
import { currentWorklist } from "@/lib/worklist";

const c = safetyCopy("en");
const subject = (over: Partial<ReferralSubject> = {}): ReferralSubject => ({
  household: getHousehold("demo-hh-1"),
  personName: "Sunita Sharma",
  module: "maternal",
  readings: [{ key: "bp", value: "148/96" }],
  hits: screenPregnancy({ bloodPressure: "148/96", hemoglobin: 6.8, text: "blurred vision" }),
  simulated: false,
  ...over,
});

beforeEach(() => {
  localStorage.clear();
  setLang("en");
  seedDemoDataIfNeeded();
  voice.speak.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the alert", () => {
  test("says what was found, where the limit is written, and that a person decides", () => {
    render(<SafetyAlert subject={subject()} />);
    expect(screen.getByRole("alert").getAttribute("data-level")).toBe("refer_now");
    expect(screen.getByText("BP 140/90 or above (148/96)")).toBeTruthy();
    expect(screen.getByText(/ASHA Module 6, page 28/)).toBeTruthy();
    expect(screen.getByText(c.decides)).toBeTruthy();
    expect(listReferrals().some((r) => r.flags)).toBe(false); // nothing is made by itself
  });
  test("is said once, and only when the microphone is quiet", () => {
    vi.useFakeTimers();
    const view = render(<SafetyAlert subject={subject()} aloud quiet={false} />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(voice.speak).not.toHaveBeenCalled();
    view.rerender(<SafetyAlert subject={subject()} aloud quiet />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(voice.speak).toHaveBeenCalledTimes(1);
    expect(voice.speak.mock.calls[0][0]).toBe("Refer now. Blurred vision, BP 148/96, Hemoglobin 6.8.");
    view.rerender(<SafetyAlert subject={subject()} aloud quiet />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(voice.speak).toHaveBeenCalledTimes(1);
  });
  test("something only to tell the ANM makes no referral button", () => {
    render(<SafetyAlert subject={subject({ hits: screenPregnancy({ hemoglobin: 10 }) })} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(c.makeSlip)).toBeNull();
    expect(currentActions().refer).toBeUndefined();
  });
  test("without a household there is nothing to save to", () => {
    render(<SafetyAlert subject={subject({ household: null })} />);
    expect((screen.getByText(c.needHousehold).closest("button") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("the referral", () => {
  test("by touch: checked first, then slip, follow-up for tomorrow, and first on the list until seen", async () => {
    render(<SafetyAlert subject={subject()} />);
    fireEvent.click(screen.getByText(c.makeSlip));
    // Outside the animated card, and typing keeps the cursor in the field
    expect(screen.getByRole("alert").contains(screen.getByRole("dialog"))).toBe(false);
    screen.getByLabelText(c.workerName).focus();
    fireEvent.change(screen.getByLabelText(c.workerName), { target: { value: "Test Worker" } });
    expect(document.activeElement).toBe(screen.getByLabelText(c.workerName));
    fireEvent.click(screen.getByText(c.save));
    await waitFor(() => expect(screen.getByRole("article", { name: c.slipTitle })).toBeTruthy());

    const made = listReferrals().find((r) => r.flags)!;
    expect(made).toMatchObject({ household_id: "demo-hh-1", status: "referred", urgency: "priority", facility: "PHC", referring_worker: "Test Worker", is_demo: true });
    expect(made.flags!.map((f) => f.id)).toEqual(["sign_blurred_vision", "high_bp", "severe_anaemia"]);
    expect(listFollowUps("demo-hh-1").some((f) => f.due_date === addDaysISO(todayISO(), 1) && f.title.startsWith(c.followUp))).toBe(true);

    // Made during today's visit: not something the visit before had left open
    const today = { ...listRecords().find((r) => r.household_id === "demo-hh-1")!, id: "now", created_at: new Date(Date.now() + 1000).toISOString() };
    const story = buildContinuity(today, getVisitBefore(listRecords().filter((r) => r.household_id === "demo-hh-1"), today), listFollowUps("demo-hh-1"));
    expect(story.previous!.openFollowUps.some((f) => f.referral_id)).toBe(false);

    const text = slipText(made, getHousehold("demo-hh-1"), "en");
    expect(text).toContain("RMP-014");
    expect(text).toContain("Hemoglobin below 7 (6.8 g/dL)");
    expect(text).toContain(c.demo);
    expect(text).toContain(c.decides);
  });
  test("by voice: the screen offers it, and the same one is never made twice", async () => {
    render(<SafetyAlert subject={subject()} />);
    await act(async () => void (await currentActions().refer!.create()));
    expect(listReferrals().filter((r) => r.flags)).toHaveLength(1);
    expect(currentActions().refer).toBeUndefined();
    cleanup();
    render(<SafetyAlert subject={subject()} />);
    expect(screen.getByText(new RegExp(c.made))).toBeTruthy();
  });
  test("replayed speech makes no work for a real household", async () => {
    const real = { ...getHousehold("demo-hh-1")!, is_demo: false };
    const before = listFollowUps().length;
    render(<SafetyAlert subject={subject({ household: real, simulated: true })} />);
    await act(async () => void (await currentActions().refer!.create()));
    expect(listFollowUps()).toHaveLength(before);
    expect(listReferrals().find((r) => r.flags)!.is_demo).toBe(true);
  });
});

describe("the morning route", () => {
  test("the demo starts with one household past a limit, until she has been seen", async () => {
    expect(priorityItems(currentWorklist()).map((i) => [i.household_name, i.priority!.level, i.priority!.referred])).toEqual([["Kamla Devi", "refer_now", false]]);
    render(<SafetyAlert subject={subject({ household: getHousehold("demo-hh-2"), personName: "Kamla Devi", hits: screenPregnancy({ bloodPressure: "146/94" }) })} />);
    await act(async () => void (await currentActions().refer!.create()));
    expect(priorityItems(currentWorklist())[0].priority!.referred).toBe(true);
    updateReferralStatus(listReferrals().find((r) => r.flags)!.id, "attended", { attendance_confirmed: true });
    expect(priorityItems(currentWorklist())).toEqual([]);
    await act(async () => void (await resetDemoData()));
    expect(listReferrals().some((r) => r.flags)).toBe(false);
    expect(priorityItems(currentWorklist())[0]).toMatchObject({ household_name: "Kamla Devi", priority: { referred: false } });
  });
});

describe("village offline mode", () => {
  test("keeps voice on the phone, and gives the old setting back", () => {
    render(<VillageMode />);
    fireEvent.click(screen.getByRole("switch"));
    expect([isVillageMode(), getOnlyDevice()]).toEqual([true, true]);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("switch"));
    expect([isVillageMode(), getOnlyDevice()]).toEqual([false, false]);

    setOnlyDevice(true); // chosen by the worker before
    setVillageMode(true);
    setVillageMode(false);
    expect(getOnlyDevice()).toBe(true);
  });
});

describe("the pregnancy register", () => {
  test("rows hold only checked values, with the demo marked", () => {
    const records = listRecords();
    const kamla = records.find((r) => r.household_id === "demo-hh-2")!;
    const rows = pregnancyRows([kamla, { ...kamla, id: "x", meta: { ...kamla.meta, blood_pressure: { status: "needs_check" } } }], listHouseholds(), [], "en");
    expect(rows[0]).toMatchObject({ householdCode: "KSP-008", name: "Kamla Devi", stage: "6 mo", bp: "146/94", hb: "", iron: "no", urgent: true, demo: true });
    expect(rows[1]).toMatchObject({ bp: "", urgent: false });
    // Hemoglobin 10.8 is only to tell the ANM, so it is no reason for sending
    expect(pregnancyRows(records, listHouseholds(), [], "en").find((r) => r.hb === "10.8")!.signs).toBe("");
  });
  test("a name cannot run as a formula, and commas and quotes survive", () => {
    expect(toCsv(["a", "b"], [["=1+1", 'say "hi", ok']])).toBe('﻿"a","b"\r\n"\'=1+1","say ""hi"", ok"');
  });
});
