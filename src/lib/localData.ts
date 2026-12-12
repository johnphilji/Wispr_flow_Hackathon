/**
 * localData.ts – React side of the local store: opening it, and refreshing screens when it changes.
 */

"use client";

import { useEffect, useRef } from "react";
import { initLocalStore, subscribeLocalData, type LocalStoreState } from "./db/localStore";
import { isValidRecord } from "./storage";
import { isValidHousehold } from "./households";
import { isValidFollowUp } from "./followups";

export function openLocalData(): Promise<LocalStoreState> {
  return initLocalStore({
    household: isValidHousehold,
    visit: isValidRecord,
    followup: isValidFollowUp,
  });
}

/** Run `refresh` now and whenever data changes: a save, another tab, or a cloud sync. */
export function useLocalData(refresh: () => void): void {
  const latest = useRef(refresh);
  latest.current = refresh;
  useEffect(() => {
    latest.current();
    return subscribeLocalData(() => latest.current());
  }, []);
}
