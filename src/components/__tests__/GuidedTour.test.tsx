// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const voice = vi.hoisted(() => ({ speak: vi.fn(), stopSpeaking: vi.fn() }));
vi.mock("@/lib/speak", () => voice);
const guide = vi.hoisted(() => ({ openGuide: vi.fn(), BRIEFING: "briefing" }));
vi.mock("@/lib/guide/bus", () => guide);

import { GuidedTour } from "../GuidedTour";
import { setLang } from "@/lib/lang";
import { askForGreeting, tourCopy } from "@/lib/tourCopy";
import { setWorker } from "@/lib/worker";

const c = tourCopy("en");
beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  setLang("en");
  voice.speak.mockClear();
  guide.openGuide.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const pass = () => act(() => void vi.advanceTimersByTime(600));

test("first login: greets by name, speaks every step, then asks what to do", () => {
  setWorker({ name: "Meena Devi", id: "", facility: "" });
  askForGreeting();
  render(<GuidedTour />);
  pass();
  expect(voice.speak.mock.calls[0][0]).toContain("Namaste Meena!");
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: c.next }));
  expect(voice.speak).toHaveBeenLastCalledWith(c.steps.voice, "en");
  fireEvent.click(screen.getByRole("button", { name: c.done }));
  expect(guide.openGuide).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("dialog")).toBeNull();
});
test("next login: no tour, only the question; no login, nothing", () => {
  render(<GuidedTour />);
  pass();
  expect(voice.speak).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: c.open }));
  fireEvent.click(screen.getByRole("button", { name: c.skip }));
  expect(guide.openGuide).not.toHaveBeenCalled();
  cleanup();
  askForGreeting();
  render(<GuidedTour />);
  pass();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(guide.openGuide).toHaveBeenCalledTimes(1);
});
