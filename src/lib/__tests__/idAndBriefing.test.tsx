// @vitest-environment jsdom
/** Card reading, the "check later" list, the day's briefing and hands-free listening. */

import "fake-indexeddb/auto";
import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), prefetch: vi.fn() }), usePathname: () => "/verify-queue", useSearchParams: () => new URLSearchParams() }));

import { POST } from "@/app/api/ai/id-ocr/route";
import VerifyQueuePage from "@/app/verify-queue/page";
import { ageFrom, cleanIdResult } from "../ai/idCard";
import { createBackup } from "../backup";
import { buildBriefing } from "../briefing";
import { closeLocalStoreForTests, companionSaved, getDb } from "../db/localStore";
import type { DueItem } from "../dueList";
import { parseGuideCommand } from "../guide/commands";
import { eraseOldPhotos, finishCheck, getPhoto, keepPhoto, membersToCheck } from "../idScans";
import { setLang, type AppLang } from "../lang";
import { openLocalData } from "../localData";
import { createMember, getMember, listMembers, updateMember } from "../members";
import { parseNameAge } from "../memberSpeech";
import { HOLD_MS, LEARN_MS, speechDetector } from "../voice/bargeIn";

const TODAY = "2026-12-13";
const PHOTO = "data:image/jpeg;base64,AAAA";

describe("age from a card", () => {
  test.each([
    ["1996-12-13", 30], // birthday today
    ["1996-12-14", 29], // tomorrow
    ["2024-02-29", 2],
    ["2026-12-13", 0],
    [1996, 30],
    ["2026-12-14", undefined], // not born yet
    ["2001-02-29", undefined], // no such day
    ["1996-13-01", undefined],
    ["14/05/1996", undefined],
    ["1880-01-01", undefined],
    [1800, undefined],
    [undefined, undefined],
  ])("%s → %s", (birth, age) => expect(ageFrom(birth, TODAY)).toBe(age));
  test("29 February: a year older from 1 March", () => {
    expect(ageFrom("2000-02-29", "2026-02-28")).toBe(25);
    expect(ageFrom("2000-02-29", "2026-03-01")).toBe(26);
  });
});

describe("only name, birth date and gender get through", () => {
  test("numbers and extra fields are dropped", () => {
    const p = cleanIdResult({ fullName: "Sunita  Devi", dateOfBirth: "1996-05-14", gender: "female", aadhaarNumber: "1234 5678 9012", notes: "no. 1234", address: "x" }, TODAY);
    expect(p).toEqual({ name: "Sunita Devi", birth_date: "1996-05-14", age: 30, sex: "F" });
  });
  test.each(["Sunita 1234 5678 9012", "ABCDE1234F", "सुनीता १२३४", "", "x", "<b>Sunita</b>", null])("refuses the name %s", (fullName) => {
    expect(cleanIdResult({ fullName }, TODAY)).toBeNull();
  });
  test("year only, or an impossible date", () => {
    expect(cleanIdResult({ fullName: "सुनीता देवी", yearOfBirth: 1996 }, TODAY)).toEqual({ name: "सुनीता देवी", birth_year: 1996, age: 30 });
    expect(cleanIdResult({ fullName: "Ravi", dateOfBirth: "2031-01-01", gender: "?" }, TODAY)).toEqual({ name: "Ravi" });
  });
});

describe("the server route", () => {
  const ask = (body: object) =>
    POST(new Request("https://app.test/api/ai/id-ocr", { method: "POST", headers: { origin: "https://app.test", host: "app.test" }, body: JSON.stringify(body) }));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  test("a key alone does not switch it on", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubEnv("GEMINI_ID_SCAN", "");
    expect(await (await ask({ check: true })).json()).toEqual({ ready: false });
  });
  test("an ID number in the model's answer never reaches the phone", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubEnv("GEMINI_ID_SCAN", "on");
    const text = JSON.stringify({ fullName: "Sunita Devi", yearOfBirth: 1996, gender: "female", idNumber: "1234 5678 9012" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }))));
    const body = await (await ask({ image: PHOTO })).text();
    expect(body).toContain("Sunita Devi");
    expect(body).not.toMatch(/1234|5678|9012/);
    expect((await ask({ image: "https://evil.test/a.jpg" })).status).toBe(400);
  });
});

describe("added without internet, checked later", () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem("asha.demo_seeded.v1", "1");
    await openLocalData();
    for (const table of getDb()!.tables) await table.clear();
  });
  afterEach(async () => {
    cleanup();
    vi.unstubAllGlobals();
    await closeLocalStoreForTests();
  });
  const waiting = async () => {
    const m = createMember({ household_id: "h1", name: "Sunita Dev", age: 28, sex: "F" });
    updateMember(m.id, { check_status: "pending_photo" });
    await companionSaved();
    await keepPhoto(m.id, PHOTO);
    return m;
  };

  test("the card is accepted: spelling changes, the old one is kept, the photo is gone", async () => {
    const m = await waiting();
    expect(membersToCheck().map((x) => x.id)).toContain(m.id);
    await finishCheck(m.id, "verified_id", { name: "Sunita Devi", birth_date: "1996-05-14", age: 30, sex: "F" });
    expect(getMember(m.id)).toMatchObject({ name: "Sunita Devi", age: 30, check_status: "verified_id", first_written_name: "Sunita Dev" });
    expect(await getPhoto(m.id)).toBeNull();
    expect(membersToCheck().map((x) => x.id)).not.toContain(m.id);
  });
  test("her own spelling is kept: nothing else changes, the photo is gone", async () => {
    const m = await waiting();
    await finishCheck(m.id, "verified_manual");
    expect(getMember(m.id)).toMatchObject({ name: "Sunita Dev", age: 28, check_status: "verified_manual" });
    expect(await getPhoto(m.id)).toBeNull();
  });
  test("a photo is never in a backup and is erased after 7 days, with the member still to check", async () => {
    const m = await waiting();
    expect(JSON.stringify(createBackup())).not.toContain("AAAA");
    await eraseOldPhotos();
    expect(await getPhoto(m.id)).toBe(PHOTO);
    await eraseOldPhotos(Date.now() + 8 * 86_400_000);
    expect(await getPhoto(m.id)).toBeNull();
    expect(getMember(m.id)?.check_status).toBe("pending_review");
  });
  test("on screen: read the card, compare, accept", async () => {
    const m = await waiting();
    setLang("en");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ready: true, person: { name: "Sunita Devi", age: 30, birth_date: "1996-05-14", sex: "F" } }))));
    render(<VerifyQueuePage />);
    fireEvent.click(await screen.findByRole("button", { name: "Read the card now" }));
    fireEvent.click(await screen.findByRole("button", { name: "The card is right" }));
    await waitFor(() => expect(getMember(m.id)?.name).toBe("Sunita Devi"));
    await screen.findByText("All names are checked.");
    expect(listMembers().filter((x) => x.name === "Sunita Dev")).toHaveLength(0);
  });
});

test.each([
  ["Sunita Devi 28 saal", "Sunita Devi", 28],
  ["sunita devi, umar 28 saal", "Sunita Devi", 28],
  ["naam Ramesh hai", "Ramesh", undefined],
  ["सुनीता देवी अट्ठाईस साल", "सुनीता देवी", 28],
  ["सुनीता देवी 28 वर्षे", "सुनीता देवी", 28],
  ["ಸುನೀತಾ ದೇವಿ 28 ವರ್ಷ", "ಸುನೀತಾ ದೇವಿ", 28],
  ["Meena 280 saal", "Meena", undefined],
])("heard: %s", (text, name, age) => {
  const r = parseNameAge(text);
  expect(r.age).toBe(age);
  expect(r.name).toContain(name);
});

describe("the day's briefing", () => {
  const item = (id: string, bucket: DueItem["bucket"]): DueItem => ({ key: id, household_id: id, household_name: id, is_demo: false, kind: "follow_up" as DueItem["kind"], bucket });
  const build = (items: DueItem[], online = true, lang: AppLang = "en") =>
    buildBriefing({ hello: "Hello Meena!", items, openReferrals: 1, namesToCheck: 2, online, lang, reason: () => "BP 150/96." });
  test("counts homes once, names the first, and asks", () => {
    const b = build([item("Kamla", "today"), item("Kamla", "overdue"), item("Pooja", "today"), item("Later", "week" as DueItem["bucket"])]);
    expect(b.say).toBe("Hello Meena! Today there are 2 homes to see. First, Kamla: BP 150/96. 2 names also need a spelling check. Where shall we start?");
  });
  test("without internet the card check is not brought up; an empty day says so", () => {
    expect(build([], false).say).toBe("Hello Meena! Nothing is pending today. Where shall we start?");
  });
  test.each(["hi", "hinglish", "en", "mr", "kn"] as AppLang[])("every button is understood (%s)", (lang) => {
    for (const o of build([item("Kamla", "today")], true, lang).options) expect(parseGuideCommand(o).kind, o).not.toBe("unknown");
  });
});

test.each([
  ["naya member jodo", "new_member"],
  ["Sunita ke ghar mein naya sadasya jodo", "new_member"],
  ["नया सदस्य जोड़ो", "new_member"],
  ["scan id card", "new_member"],
  ["naya ghar jodo", "new_household"],
  ["naam ki jaanch kholo", "page"],
  ["meri kit dikhao", "page"],
])("command: %s", (text, kind) => expect(parseGuideCommand(text).kind).toBe(kind));
test("the named household is kept", () => {
  expect(parseGuideCommand("Sunita ke ghar mein naya sadasya jodo")).toEqual({ kind: "new_member", name: "sunita" });
});

describe("hands-free", () => {
  const run = (level: (ms: number) => number, until = 6000): number | null => {
    const heard = speechDetector();
    for (let ms = 0; ms <= until; ms += 50) if (heard(level(ms), ms)) return ms;
    return null;
  };
  const from = LEARN_MS + 1000;
  test("steady noise, a short bang, and Saathi's own steady voice do not interrupt", () => {
    expect(run(() => 0.02)).toBeNull();
    expect(run((ms) => (ms >= from && ms < from + 150 ? 0.4 : 0.01))).toBeNull();
    expect(run(() => 0.06)).toBeNull();
  });
  test("someone speaking does, after the waiting time", () => {
    const at = run((ms) => (ms >= from ? 0.2 : 0.01));
    expect(at).toBeGreaterThanOrEqual(from + HOLD_MS);
    expect(at).toBeLessThan(from + HOLD_MS + 150);
  });
});
