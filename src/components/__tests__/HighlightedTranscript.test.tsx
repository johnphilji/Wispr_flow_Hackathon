// @vitest-environment jsdom
/** Typing a visit letter by letter, as a person does: every space must stay. */

import React, { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HighlightedTranscript } from "../live/HighlightedTranscript";
import { createInitialLiveState, rebuildFromText } from "@/lib/live/reconcile";

afterEach(cleanup);

function Screen() {
  const [state, setState] = useState(() => createInitialLiveState("2026-12-13"));
  return (
    <>
      <HighlightedTranscript state={state} inputMode="typed" editRequest={1} onManualTextChange={(text) => setState((s) => rebuildFromText(s, text, "2026-12-13"))} />
      <output>{String(state.fields.weight_kg.value)}</output>
      <button onClick={() => setState(createInitialLiveState("2026-12-13"))}>clear</button>
    </>
  );
}

test("spaces typed one at a time are kept, and the value is read", () => {
  render(<Screen />);
  const box = screen.getByLabelText("Editable visit transcript") as HTMLTextAreaElement;
  for (const letter of "today weight 54 kilo ") fireEvent.change(box, { target: { value: box.value + letter } });
  expect(box.value).toBe("today weight 54 kilo ");
  expect(screen.getByRole("status").textContent).toBe("54");
  fireEvent.click(screen.getByText("clear"));
  expect(box.value).toBe("");
});
