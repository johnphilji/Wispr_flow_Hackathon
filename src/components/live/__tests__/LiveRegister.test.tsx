// @vitest-environment jsdom
/**
 * React Testing Library component tests for Live Register UI.
 */

import React from "react";
import { describe, test, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { LiveRecord } from "../LiveRecord";
import { HighlightedTranscript } from "../HighlightedTranscript";
import { createInitialLiveState, reconcile } from "@/lib/live/reconcile";

describe("Live Register components", () => {
  test("LiveRecord renders tentative ('sun raha hoon' + dashed border) vs settled styling", () => {
    let state = createInitialLiveState("2026-11-28");
    state = reconcile(
      state,
      { kind: "interim", text: "wajan 54 kilo", t: 100 },
      "2026-11-28"
    );

    const { container, rerender } = render(
      React.createElement(LiveRecord, {
        state,
        onLockField: () => {},
        onResolveAmbiguity: () => {},
      })
    );

    expect(screen.getByText("sun raha hoon")).toBeTruthy();
    const weightCard = container.querySelector('[data-field="weight_kg"]');
    expect(weightCard?.getAttribute("data-status")).toBe("tentative");
    expect(weightCard?.className).toContain("border-dashed");

    // Settle on final
    state = reconcile(
      state,
      { kind: "final", text: "wajan 54 kilo", t: 500 },
      "2026-11-28"
    );
    rerender(
      React.createElement(LiveRecord, {
        state,
        onLockField: () => {},
        onResolveAmbiguity: () => {},
      })
    );
    const settledCard = container.querySelector('[data-field="weight_kg"]');
    expect(settledCard?.getAttribute("data-status")).toBe("settled");
    expect(settledCard?.className).toContain("border-solid");
  });

  test("Correction chip shows struck-through old value and new value (7 -> 8)", () => {
    let state = createInitialLiveState("2026-11-28");
    state = reconcile(
      state,
      {
        kind: "final",
        text: "Saatva mahina chal raha hai, nahi aathva mahina.",
        t: 500,
      },
      "2026-11-28"
    );

    render(
      React.createElement(LiveRecord, {
        state,
        onLockField: () => {},
        onResolveAmbiguity: () => {},
      })
    );

    const correctionsRegion = screen.getByLabelText("Detected corrections");
    const delEl = within(correctionsRegion).getByText("7");
    expect(delEl.tagName.toLowerCase()).toBe("del");
    const newEl = within(correctionsRegion).getByText("8");
    expect(newEl.tagName.toLowerCase()).toBe("strong");
  });

  test("HighlightedTranscript shows permanent simulated label when inputMode is simulated", () => {
    const state = reconcile(
      createInitialLiveState("2026-11-28"),
      { kind: "final", text: "Aaj Sunita ke ghar gayi.", t: 200 },
      "2026-11-28"
    );

    render(
      React.createElement(HighlightedTranscript, {
        state,
        inputMode: "simulated",
        onManualTextChange: () => {},
      })
    );

    expect(
      screen.getByText("Simulated demo narration – not live voice")
    ).toBeTruthy();
  });
});
