/**
 * bus.ts – Connects screens with the one Voice Guide that lives above all routes.
 * A screen offers what can be done on it now; it can also hand over a command it heard itself.
 */

"use client";

import { useEffect, useRef } from "react";
import { exactControl, isNavigation } from "./commands";

export interface PageActions {
  /** Household this screen is about. */
  householdId?: string | null;
  /** Start dictating here. */
  dictate?: () => void;
  next?: () => void;
  /** Resolves true once the visit is on the device. */
  save?: () => Promise<boolean>;
  saveBlocked?: { text: string; confirm?: () => void };
  /** Apply a spoken correction; returns the reply. */
  correct?: (text: string) => string;
  discard?: () => void;
  /** A referral limit was crossed here: what to say, and how to make the referral once agreed. */
  refer?: { summary: string; create: () => Promise<boolean> };
  /** Read this screen's current question again. */
  repeat?: () => void;
}

const offered = new Map<symbol, { current: PageActions }>();

/** Everything the mounted screens offer at this moment. */
export function currentActions(): PageActions {
  const merged: PageActions = {};
  offered.forEach((ref) => {
    for (const [key, value] of Object.entries(ref.current)) {
      if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
    }
  });
  return merged;
}

export function useGuideActions(actions: PageActions): void {
  const ref = useRef(actions);
  ref.current = actions;
  useEffect(() => {
    const id = Symbol("guide");
    offered.set(id, ref);
    return () => {
      offered.delete(id);
    };
  }, []);
}

let listener: ((command: string | null) => void) | null = null;

export function connectGuide(fn: (command: string | null) => void): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

/** Start with what matters today instead of a plain hello. */
export const BRIEFING = "\u0000briefing";

/** "Hey Saathi" was heard, with nothing after it. */
export const WAKE = "\u0000wake";

/** Open the guide, optionally with something already said. */
export function openGuide(command: string | null = null): void {
  listener?.(command);
}

/**
 * For screens with their own microphone: "save karo" said during dictation is an instruction, not
 * part of the visit. Only complete control phrases and "teekakaran kholo" count, so ordinary
 * sentences are never taken.
 */
export function handOverControl(heard: string): boolean {
  if (!listener || !(exactControl(heard) || isNavigation(heard))) return false;
  const run = listener;
  // After the current recogniser event has finished.
  setTimeout(() => run(heard), 0);
  return true;
}
