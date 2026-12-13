// @vitest-environment jsdom
/** The guide on screen: speaks, then listens, one microphone, and acts on real (local) data. */

import React from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn(), path: "/dashboard" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => nav.path,
}));

import { VoiceGuide, VoiceGuideButton } from "../VoiceGuide";
import { VoiceAnswerBar } from "../VoiceAnswerBar";
import { useGuideActions, type PageActions } from "@/lib/guide/bus";
import { FakeRecognition, installFakeRecognition, removeRecognition } from "@/test/fakeRecognition";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { getTranslations } from "@/lib/i18n";

const t = getTranslations("hi");
const g = t.guide;
const phase = () => document.querySelector("[data-phase]")?.getAttribute("data-phase");

/** speechSynthesis under test control: speech lasts until finishSpeaking(). */
let utterance: { text: string; onend: (() => void) | null } | null = null;
const spoken: string[] = [];
const finishSpeaking = async () => {
  await act(async () => {
    utterance?.onend?.();
    await vi.advanceTimersByTimeAsync(350);
  });
};
const say = async (text: string) => {
  await act(async () => {
    FakeRecognition.last.hear(text, true);
    await vi.advanceTimersByTimeAsync(0);
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  nav.push.mockReset();
  nav.path = "/dashboard";
  spoken.length = 0;
  utterance = null;
  installFakeRecognition();
  seedDemoDataIfNeeded();
  vi.stubGlobal("SpeechSynthesisUtterance", class { onend = null; constructor(public text: string) {} });
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      getVoices: () => [{ name: "Hindi (India)", lang: "hi-IN", voiceURI: "hi", default: false, localService: true }],
      cancel: () => {},
      speak: (u: typeof utterance) => {
        utterance = u;
        spoken.push(u!.text);
      },
    },
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  removeRecognition();
});

function Screen(actions: PageActions) {
  useGuideActions(actions);
  return null;
}
const openGuidePanel = () => fireEvent.click(screen.getByRole("button", { name: g.open }));

test("greets, opens the microphone only after speaking, and finds Sunita", async () => {
  render(<><VoiceGuideButton /><VoiceGuide /></>);
  openGuidePanel();
  expect(phase()).toBe("greeting");
  expect(spoken).toEqual(["नमस्ते! आज आप क्या करना चाहती हैं?"]); // said in Hindi script, shown as written
  expect(FakeRecognition.instances).toHaveLength(0); // silent while it speaks
  await finishSpeaking();
  expect(phase()).toBe("listening");
  expect(FakeRecognition.instances).toHaveLength(1);

  await say("Sunita ke ghar jaana hai");
  expect(nav.push).toHaveBeenCalledWith("/households/view?id=demo-hh-1");
  expect(screen.getByText(g.found("Sunita Sharma"))).toBeTruthy();
  expect(phase()).toBe("speaking");
  await finishSpeaking();
  await say("haan");
  expect(spoken[spoken.length - 1]).toContain("पिछली विज़िट");
  await finishSpeaking();
  expect(phase()).toBe("confirming");
  await say("visit shuru karo");
  expect(spoken[spoken.length - 1]).toBe("बोलना शुरू कीजिए।");
  expect(nav.push).toHaveBeenCalledTimes(1); // dictation waits for the last word
  await finishSpeaking();
  expect(nav.push).toHaveBeenLastCalledWith("/visit?householdId=demo-hh-1&listen=1");
  expect(phase()).toBeUndefined();
});

test("a new household is written only after yes, and works by typing with no microphone", async () => {
  removeRecognition();
  render(<><VoiceGuideButton /><VoiceGuide /></>);
  openGuidePanel();
  const type = async (text: string) => {
    fireEvent.change(screen.getByLabelText(g.typeHere), { target: { value: text } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: g.send }));
      await vi.advanceTimersByTimeAsync(0);
    });
  };
  await type("naya ghar banao");
  await type("Meena Rao");
  await type("Sonpur");
  expect(listHouseholds().some((h) => h.name === "Meena Rao")).toBe(false);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: g.yes }));
    await vi.advanceTimersByTimeAsync(0);
  });
  const made = listHouseholds().find((h) => h.name === "Meena Rao");
  expect(made?.village).toBe("Sonpur");
  expect(nav.push).toHaveBeenCalledWith(`/households/view?id=${made!.id}`);
});

test("save is asked first, then reports what really happened", async () => {
  nav.path = "/visit";
  const save = vi.fn().mockResolvedValue(false);
  render(<><Screen save={save} /><VoiceGuideButton /><VoiceGuide /></>);
  openGuidePanel();
  await finishSpeaking();
  await say("save karo");
  expect(save).not.toHaveBeenCalled();
  await finishSpeaking();
  await say("haan");
  expect(save).toHaveBeenCalledTimes(1);
  expect(screen.getByText(g.notSaved)).toBeTruthy();
});

test("taking over the microphone closes the other listener; controls heard there reach the guide", async () => {
  const onAnswer = vi.fn();
  render(
    <>
      <VoiceAnswerBar lang="hi" placeholder="p" inputLabel="answer" onAnswer={onAnswer} />
      <VoiceGuideButton />
      <VoiceGuide />
    </>
  );
  fireEvent.click(screen.getByRole("button", { name: t.finale.chat.speakAnswer }));
  const first = FakeRecognition.last;
  openGuidePanel();
  expect(first.aborted).toBe(true);
  await finishSpeaking();
  fireEvent.click(screen.getByRole("button", { name: g.close }));

  fireEvent.click(screen.getByRole("button", { name: t.finale.chat.speakAnswer }));
  await say("dobara bolo");
  expect(onAnswer).not.toHaveBeenCalled();
  expect(phase()).toBeTruthy();
});

test("silence pauses instead of listening for ever; Escape closes", async () => {
  render(<><VoiceGuideButton /><VoiceGuide /></>);
  openGuidePanel();
  await finishSpeaking();
  act(() => FakeRecognition.last.fail("no-speech"));
  expect(phase()).toBe("paused");
  expect(screen.getByText(g.nothingHeard)).toBeTruthy();
  const count = FakeRecognition.instances.length;
  await act(async () => void (await vi.advanceTimersByTimeAsync(20_000)));
  expect(FakeRecognition.instances).toHaveLength(count);
  fireEvent.keyDown(screen.getByRole("region", { name: g.title }), { key: "Escape" });
  expect(phase()).toBeUndefined();
});

test("offline page changes reload the app: the conversation continues on the new page", async () => {
  const first = render(<><VoiceGuideButton /><VoiceGuide /></>);
  openGuidePanel();
  await finishSpeaking();
  await say("Sunita ka ghar kholo");
  first.unmount(); // the full reload
  nav.path = "/households/view";
  render(<><VoiceGuideButton /><VoiceGuide /></>);
  expect(screen.getByText(g.found("Sunita Sharma"))).toBeTruthy();
  await finishSpeaking();
  await say("haan");
  expect(spoken[spoken.length - 1]).toContain("पिछली विज़िट");
  cleanup();
  render(<VoiceGuide />); // an ordinary reload later does not reopen it
  expect(phase()).toBeUndefined();
});

test("an unknown question goes online only after yes, without the household's name", async () => {
  const sent: Array<Record<string, unknown>> = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    sent.push(body);
    return new Response(JSON.stringify(body.check ? { ready: true } : { ready: true, answer: { reply: "ANM se poochhein.", spoken: "ANM se poochhein." } }));
  }));
  render(<><VoiceGuideButton /><VoiceGuide /></>);
  fireEvent.click(screen.getByRole("button", { name: g.open }));
  const type = async (text: string) => {
    fireEvent.change(screen.getByLabelText(g.typeHere), { target: { value: text } });
    await act(async () => {
      fireEvent.submit(screen.getByLabelText(g.typeHere).closest("form")!);
      await vi.advanceTimersByTimeAsync(20);
    });
  };
  await type("Sunita ko neend kyun nahi aati");
  expect(sent.filter((b) => b.question)).toHaveLength(0);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: g.yes }));
    await vi.advanceTimersByTimeAsync(20);
  });
  expect(screen.getByText("ANM se poochhein.")).toBeTruthy();
  const q = sent.filter((b) => b.question);
  expect(q).toHaveLength(1);
  expect(q[0].question).not.toMatch(/sunita/i);
  vi.unstubAllGlobals();
});
