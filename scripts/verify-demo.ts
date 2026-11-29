/**
 * Deterministic replay verification for Live Register.
 * Run with: npx tsx scripts/verify-demo.ts
 */

import { DEMO_TIMELINE } from "../src/data/asr-timelines";
import { createInitialLiveState, reconcile } from "../src/lib/live/reconcile";

function runForRefDate(refDate: string) {
  let state = createInitialLiveState(refDate);
  for (const event of DEMO_TIMELINE.events) {
    state = reconcile(state, event, refDate);
  }

  console.log(`\n=== Live Register Replay (refDate = ${refDate}) ===`);
  const fieldRows = Object.entries(state.fields).map(([field, fs]) => ({
    field,
    value: fs?.value,
    status: fs?.status,
    phrase: fs?.phrase ?? "",
  }));
  console.table(fieldRows);

  console.log(`Corrections (${state.corrections.length}):`);
  console.table(
    state.corrections.map((c) => ({
      field: c.field,
      from: c.from,
      to: c.to,
      cue: c.cue,
      seq: c.seq,
    }))
  );
}

runForRefDate("2026-11-28");
runForRefDate("2026-11-30");
