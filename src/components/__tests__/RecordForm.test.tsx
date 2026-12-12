// @vitest-environment jsdom
/** The voice form on screen: fills from speech, asks before saving anything doubtful, saves once. */

import React from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn(), query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, back: nav.back }),
  usePathname: () => "/record",
  useSearchParams: () => new URLSearchParams(nav.query),
}));

import RecordPage from "@/app/record/page";
import { VoiceGuide } from "../VoiceGuide";
import { listActivities } from "@/lib/activities";
import { listFollowUps } from "@/lib/followups";
import { formCopy } from "@/lib/forms/copy";
import { createHousehold } from "@/lib/households";
import { getTranslations } from "@/lib/i18n";
import { FakeRecognition, installFakeRecognition, removeRecognition } from "@/test/fakeRecognition";

const c = formCopy("hi");
const field = (id: string) => document.querySelector(`[data-field="${id}"]`)!;
const tick = (ms = 0) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const hear = async (text: string, final = true) => {
  await act(async () => FakeRecognition.last.hear(text, final));
  await tick();
};

let homeId = "";
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 12, 10));
  localStorage.clear();
  sessionStorage.clear();
  nav.push.mockReset();
  installFakeRecognition();
  homeId = createHousehold("Test Ghar").id;
  nav.query = `form=child&householdId=${homeId}`;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  removeRecognition();
});

test("speech fills the fields; saving needs the button and keeps what was not said as not recorded", async () => {
  render(<RecordPage />);
  fireEvent.click(screen.getByRole("button", { name: c.speak }));
  await tick();
  await hear("wajan saadhe chhe kilo taapmaan 99 agli visit 15 din baad");
  expect(field("weight_kg").textContent).toContain("6.5 kg");
  expect(field("temperature_f").textContent).toContain("99 °F");
  expect(listActivities()).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: c.save }));
  await tick();
  const [a] = listActivities();
  expect(a).toMatchObject({ module: "immunisation", subtype: "child_checkup", household_id: homeId, input_mode: "microphone", follow_up_date: "2026-12-27" });
  expect(a.fields).toMatchObject({ weight_kg: 6.5, temperature_f: 99, fever: "not_recorded", vaccines_given: "not_recorded" });
  expect(a.notes).toContain("saadhe chhe kilo");
  expect(listFollowUps(homeId)).toHaveLength(1);
  expect(sessionStorage.getItem("asha.form_draft.child")).toBeNull();
  expect(screen.getByText(getTranslations("hi").off.sync.savedHere, { selector: "p" })).toBeTruthy();
});

test("an implausible value blocks saving until the worker settles it", async () => {
  render(<RecordPage />);
  fireEvent.change(screen.getByPlaceholderText(c.wordsHint), { target: { value: "wajan 65 kilo" } });
  const save = screen.getByRole("button", { name: c.save }) as HTMLButtonElement;
  expect(field("weight_kg").getAttribute("data-status")).toBe("check");
  expect(save.disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: c.right }));
  expect(field("weight_kg").getAttribute("data-status")).toBe("heard");
  expect(save.disabled).toBe(false);
});

test("asks for what is left and takes short spoken answers", async () => {
  render(<RecordPage />);
  fireEvent.click(screen.getByRole("button", { name: c.askRest }));
  await tick(50);
  await hear("6"); // age in months
  await tick(50);
  await hear("machine kharab");
  expect(screen.getByText(c.notUnderstood)).toBeTruthy();
  await tick(50);
  await hear("saadhe chhe");
  expect(field("age_months").textContent).toContain("6");
  expect(field("weight_kg").textContent).toContain("6.5 kg");
});

test("the example is marked simulated for good, and gives a real household no follow-up", async () => {
  render(<RecordPage />);
  fireEvent.click(screen.getByRole("button", { name: c.tryExample }));
  fireEvent.change(screen.getByDisplayValue(/Baccha 6 mahine/), { target: { value: "Wajan 7 kilo. Agli visit 15 din baad." } });
  fireEvent.click(screen.getByRole("button", { name: c.save }));
  await tick();
  expect(listActivities()[0].input_mode).toBe("simulated");
  expect(listFollowUps(homeId)).toEqual([]);
});

test("an unfinished form survives a reload, and last time's values are shown", async () => {
  const first = render(<RecordPage />);
  fireEvent.change(screen.getByPlaceholderText(c.wordsHint), { target: { value: "wajan 6 kilo" } });
  first.unmount();
  const second = render(<RecordPage />);
  expect(field("weight_kg").textContent).toContain("6 kg");
  fireEvent.click(screen.getByRole("button", { name: c.save }));
  await tick();
  second.unmount();
  render(<RecordPage />);
  expect(field("weight_kg").textContent).toContain(`${c.lastTime}: 6 kg`);
});

test("'save karo' while dictating asks first and saves only after yes", async () => {
  render(
    <>
      <RecordPage />
      <VoiceGuide />
    </>
  );
  fireEvent.click(screen.getByRole("button", { name: c.speak }));
  await tick();
  await hear("wajan 6 kilo");
  await hear("save karo");
  await tick(400);
  expect(screen.getByText(getTranslations("hi").guide.saveAsk)).toBeTruthy();
  expect(listActivities()).toEqual([]);
  await hear("haan");
  await tick(50);
  expect(listActivities()).toHaveLength(1);
  expect(listActivities()[0].notes).toBe("wajan 6 kilo");
});

test("'teekakaran kholo' while dictating another form changes the form", async () => {
  nav.query = `form=general&householdId=${homeId}`;
  render(
    <>
      <RecordPage />
      <VoiceGuide />
    </>
  );
  fireEvent.click(screen.getByRole("button", { name: c.speak }));
  await tick();
  await hear("bukhar hai");
  await hear("teekakaran kholo");
  await tick(800);
  expect(nav.push).toHaveBeenCalledWith(`/record?form=child&listen=1&householdId=${homeId}`);
  expect(sessionStorage.getItem("asha.form_draft.general")).toContain("bukhar hai");
});
