/**
 * visitSession.ts – Keeps an unfinished visit for this browser tab only (sessionStorage), so a
 * reload or an accidental back press does not lose what was said. It is never listed as a
 * record: nothing is saved to the register until the worker confirms it in Step 3.
 */

import type { ChatMessage, DialogueState } from "./dialogue";
import type { LiveState } from "./live/types";
import type { InputMode, VisitDraft } from "./types";

export const VISIT_SESSION_KEY = "asha.draft";

export interface VisitSession {
  version: 1;
  refDate: string;
  householdId: string | null;
  step: 1 | 2 | 3;
  liveState: LiveState;
  inputMode: InputMode | null;
  dialogueState: DialogueState | null;
  chatMessages: ChatMessage[];
  /** Draft built from the narration when Step 2 began (see mergeAnsweredFields). */
  baseline: VisitDraft | null;
}

export function saveVisitSession(session: VisitSession): void {
  try {
    sessionStorage.setItem(VISIT_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Session storage unavailable: the visit still works, it just will not survive a reload.
  }
}

export function clearVisitSession(): void {
  try {
    sessionStorage.removeItem(VISIT_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadVisitSession(): VisitSession | null {
  try {
    const raw = sessionStorage.getItem(VISIT_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<VisitSession>;
    const usable =
      s.version === 1 &&
      typeof s.refDate === "string" &&
      (s.step === 1 || s.step === 2 || s.step === 3) &&
      typeof s.liveState?.finalText === "string" &&
      !!s.liveState.fields?.woman_name &&
      Array.isArray(s.chatMessages) &&
      (s.step === 1 || !!s.dialogueState?.draft?.meta);
    return usable ? (s as VisitSession) : null;
  } catch {
    return null;
  }
}
