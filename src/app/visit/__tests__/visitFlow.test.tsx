// @vitest-environment jsdom
/**
 * The whole visit, driven by voice through a fake recogniser: choose a household, speak, correct
 * a mistake, answer a question, confirm, and see what was stored. Also what happens when the
 * microphone fails or the page is reloaded halfway.
 */

import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn(), params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => nav.params,
  usePathname: () => "/visit",
}));

import VisitPage from "../page";
import { VoiceGuide } from "@/components/VoiceGuide";
import { FakeRecognition, installFakeRecognition, removeRecognition } from "@/test/fakeRecognition";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listRecords } from "@/lib/storage";
import { listFollowUps } from "@/lib/followups";
import { addDaysISO, todayISO } from "@/lib/dates";
import { getTranslations } from "@/lib/i18n";
import { isVillageMode, setVillageMode } from "@/lib/villageMode";

const t = getTranslations("hi");
const voice = t.finale.voice;

/** Phone and desktop layouts both exist in the DOM; the first one is enough. */
const tap = (name: string | RegExp) => fireEvent.click(screen.getAllByRole("button", { name })[0]);
const say = (text: string) => act(() => FakeRecognition.last.hear(text, true));
const answerByVoice = (text: string) => {
  tap(t.finale.chat.speakAnswer);
  say(text);
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  nav.push.mockReset();
  nav.params = new URLSearchParams({ householdId: "demo-hh-1" });
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as never;
  installFakeRecognition();
  seedDemoDataIfNeeded();
});
afterEach(cleanup);

describe("a visit by voice", () => {
  test("speak, correct, clarify, confirm, and the next action exists", async () => {
    render(<VisitPage />);
    const before = listRecords().length;

    tap(t.visit.micIdle);
    say("Aathva mahina hai. Wajan 54 kilo hai.");
    say("54 nahi, 56 kilo. Iron ki goli nahi di. Hemoglobin 10.5 hai.");
    tap(t.visit.continueBtn);

    // Only the next visit is left to ask
    answerByVoice("Parso.");
    expect(screen.getByText(/Sahi hai\?/)).toBeTruthy();
    expect(listRecords()).toHaveLength(before); // nothing is saved before confirmation
    answerByVoice("Haan.");

    tap(t.visit.proceedToConfirm);
    // Today was assumed as the visit date, so it has to be agreed to before saving
    const assumed = screen.getAllByRole("button", { name: t.confirm.theekHai });
    expect(assumed).toHaveLength(1);
    fireEvent.click(assumed[0]);
    tap(t.confirm.saveBtn);
    tap(t.confirm.saveBtn); // an impatient second tap

    await waitFor(() => expect(nav.push).toHaveBeenCalledTimes(1));
    expect(listRecords()).toHaveLength(before + 1);
    const saved = listRecords().find((r) => !r.id.startsWith("demo-"))!;
    expect(saved).toMatchObject({ household_id: "demo-hh-1", input_mode: "microphone" });
    expect(saved.values).toMatchObject({
      pregnancy_month: 8,
      weight_kg: 56,
      iron_given: false,
      hemoglobin: 10.5,
      next_visit: addDaysISO(todayISO(), 2),
    });
    expect(saved.corrections).toMatchObject([{ field: "weight_kg", from: 54, to: 56 }]);
    expect(saved.meta?.next_visit?.source_phrase).toBe("Parso.");
    expect(
      listFollowUps("demo-hh-1").find((f) => f.visit_id === saved.id)
    ).toMatchObject({ status: "pending", due_date: addDaysISO(todayISO(), 2) });
    expect(sessionStorage.getItem("asha.draft")).toBeNull();
  });

  test("a reload brings back the words and the answers", () => {
    const first = render(<VisitPage />);
    tap(t.visit.micIdle);
    say("Aathva mahina hai. Wajan 56 kilo hai. Hemoglobin 10.5. Agli visit parso hai.");
    tap(t.visit.continueBtn);
    answerByVoice("nahi di");
    first.unmount();

    render(<VisitPage />);
    expect(screen.getByText(t.finale.visit.restored)).toBeTruthy();
    expect(screen.getByRole("button", { name: t.visit.proceedToConfirm })).toBeTruthy();

    tap(t.finale.visit.startFresh);
    expect(sessionStorage.getItem("asha.draft")).toBeNull();
    expect(screen.queryByText(/56 kilo/)).toBeNull();
  });

  test("a spoken name offers the saved household instead of adding a twin", () => {
    nav.params = new URLSearchParams();
    render(<VisitPage />);
    tap(t.visit.micIdle);
    say("सुनीता के घर गई। वजन 56 किलो है।");
    expect(screen.getByText(t.finale.visit.isThis("Sunita Sharma"))).toBeTruthy();
    tap(/Sunita Sharma/);
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("demo-hh-1");
  });
});

describe("when the microphone fails", () => {
  test("denied: says so, keeps the words, and typing carries on from them", () => {
    render(<VisitPage />);
    tap(t.visit.micIdle);
    say("Wajan 54 kilo hai.");
    act(() => FakeRecognition.last.fail("not-allowed"));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain(voice.err.permission_denied);
    expect(alert.textContent).toContain(voice.kept);

    tap(voice.typeInstead);
    const box = screen.getAllByRole("textbox").find((el) => el.tagName === "TEXTAREA") as HTMLTextAreaElement;
    expect(box.value).toBe("Wajan 54 kilo hai.");
    fireEvent.change(box, { target: { value: "Wajan 57 kilo hai." } });
    tap(voice.retry);
    say("Iron ki goli di hai.");
    expect(box.value).toContain("Wajan 57 kilo hai.");
    expect(box.value).toContain("Iron ki goli di hai.");
  });

  test("offline mode without an offline voice: says so, and one tap brings voice back", () => {
    act(() => void setVillageMode(true));
    render(<VisitPage />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain(voice.err.offline_voice_missing);
    expect(alert.textContent).not.toContain("Chrome");
    tap(voice.useOnline);
    expect(isVillageMode()).toBe(false);
    say("Wajan 54 kilo hai.");
    expect(document.body.textContent).toContain("54 kilo");
  });

  test("unsupported browser: explained, and the visit can still be typed", () => {
    removeRecognition();
    render(<VisitPage />);
    expect(screen.getByRole("alert").textContent).toContain(voice.err.unsupported_browser);
    tap(voice.typeInstead);
    const box = screen.getAllByRole("textbox").find((el) => el.tagName === "TEXTAREA")!;
    fireEvent.change(box, { target: { value: "Wajan 54 kilo hai." } });
    tap(t.visit.continueBtn);
    expect(screen.getByLabelText(t.finale.chat.answerInput)).toBeTruthy();
  });

  test("being online is never shown as proof that speech works", () => {
    render(<VisitPage />);
    expect(screen.getByText(voice.netOn)).toBeTruthy();
    expect(screen.getByText(voice.svcUntested)).toBeTruthy();
    tap(t.visit.micIdle);
    say("Wajan 54 kilo hai.");
    expect(screen.getByText(voice.svcOk)).toBeTruthy();
  });
});

describe("hands-free, with the Voice Guide", () => {
  const g = t.guide;
  // Short steps: React only shows updates when act() returns.
  const wait = async (ms = 900) => {
    for (let i = 0; i < ms / 30; i++) await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
  };

  beforeEach(() => {
    vi.stubGlobal("SpeechSynthesisUtterance", class { onend: (() => void) | null = null; constructor(public text: string) {} });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ name: "Hindi (India)", lang: "hi-IN", voiceURI: "hi", default: false, localService: true }],
        cancel: () => {},
        speak: (u: { onend: (() => void) | null }) => setTimeout(() => u.onend?.(), 5),
      },
    });
  });
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    vi.unstubAllGlobals();
  });

  test("dictate, 'aage badho', review, 'haan': saved once, and commands are not in the transcript", async () => {
    nav.params = new URLSearchParams({ householdId: "demo-hh-1", listen: "1" });
    render(<><VisitPage /><VoiceGuide /></>);
    const before = listRecords().length;
    await wait(400); // the microphone opens by itself
    expect(FakeRecognition.instances).toHaveLength(1);
    say("Aathva mahina hai. Wajan 56 kilo hai. Iron ki goli di. Hemoglobin 10.5 hai. BP 120/80. Agli visit 7 din baad.");
    say("aage badho");
    await wait(); // guide -> step 2 -> nothing left to ask -> review -> guide asks
    await wait();
    expect(listRecords()).toHaveLength(before);
    // The assumed visit date is settled first, then saving itself
    say("haan");
    await wait();
    expect(screen.getByText(g.saveAsk)).toBeTruthy();
    expect(listRecords()).toHaveLength(before);
    say("haan");
    await wait();
    expect(listRecords()).toHaveLength(before + 1);
    expect(listRecords()[0].values?.weight_kg).toBe(56);
    expect(JSON.stringify(listRecords()[0])).not.toMatch(/aage badho|haan/i);
    expect(nav.push).toHaveBeenCalledTimes(1);
  }, 15_000);
});

test("internet goes away in the middle: the words stay and the visit can be saved", async () => {
  render(<VisitPage />);
  tap(t.visit.micIdle);
  say("Aathva mahina hai. Wajan 56 kilo hai. Iron ki goli di. Hemoglobin 10.5 hai. Agli visit 7 din baad.");
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  act(() => void window.dispatchEvent(new Event("offline")));
  for (let i = 0; i < 4; i++) {
    act(() => FakeRecognition.last.fail("network"));
    await act(async () => void (await new Promise((r) => setTimeout(r, 2100))));
  }
  expect(document.body.textContent).toContain("56 kilo");
  const before = listRecords().length;
  tap(t.visit.continueBtn);
  tap(t.visit.proceedToConfirm);
  fireEvent.click(screen.getAllByRole("button", { name: t.confirm.theekHai })[0]);
  tap(t.confirm.saveBtn);
  await waitFor(() => expect(listRecords()).toHaveLength(before + 1));
  vi.restoreAllMocks();
}, 15_000);

test("save is never a dead button: it asks for the open date, then saves", async () => {
  render(<VisitPage />);
  tap(t.visit.micIdle);
  say("Aathva mahina hai. Wajan 56 kilo hai. Iron ki goli di. Hemoglobin 10.5 hai. Agli visit 7 din baad.");
  const before = listRecords().length;
  tap(t.visit.continueBtn);
  tap(t.visit.proceedToConfirm);
  tap(t.confirm.saveBtn); // today's date was never spoken
  const dialog = screen.getByRole("dialog");
  expect(listRecords()).toHaveLength(before); // asked first, not saved behind her back
  fireEvent.click(within(dialog).getByRole("button", { name: t.confirm.theekHai }));
  await waitFor(() => expect(listRecords()).toHaveLength(before + 1));
  await waitFor(() => expect(nav.push).toHaveBeenCalled());
});
