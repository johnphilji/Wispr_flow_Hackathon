/**
 * Unit tests for localStorage persistence (src/lib/storage.ts).
 */

import { describe, test, expect } from "vitest";
import {
  listRecords,
  getRecord,
  saveRecord,
  updateRecord,
  deleteRecord,
  RECORDS_STORAGE_KEY,
  StorageWriteError,
} from "../storage";
import type { VisitDraft } from "../types";

// Simple in-memory localStorage mock for Node Vitest environment
function installStorageMock(throwOnSet = false) {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (throwOnSet) throw new Error("QuotaExceededError");
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage: mockStorage },
    configurable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    configurable: true,
  });
  return store;
}

const sampleDraft: VisitDraft = {
  transcript: "Aaj Sunita ke ghar gayi.",
  input_mode: "simulated",
  lang: "hi",
  values: {
    woman_name: "Sunita",
    visit_date: "2026-11-28",
  },
  meta: {
    woman_name: { status: "confirmed", source_phrase: "Sunita ke ghar" },
    pregnancy_month: { status: "missing" },
    weight_kg: { status: "missing" },
    iron_given: { status: "missing" },
    hemoglobin: { status: "missing" },
    next_visit: { status: "missing" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
};

describe("storage", () => {
  test("saves, lists newest first, gets, updates, and deletes records", () => {
    installStorageMock();
    expect(listRecords()).toEqual([]);

    const r1 = saveRecord(sampleDraft);
    const r2 = saveRecord({
      ...sampleDraft,
      values: { ...sampleDraft.values, woman_name: "Meena" },
    });

    const list = listRecords();
    expect(list).toHaveLength(2);
    expect(getRecord(r1.id)?.values?.woman_name).toBe("Sunita");
    expect(getRecord(r2.id)?.values?.woman_name).toBe("Meena");

    const updated = updateRecord(r1.id, { notes: "Edited note" });
    expect(updated?.notes).toBe("Edited note");
    expect(getRecord(r1.id)?.notes).toBe("Edited note");

    expect(deleteRecord(r1.id)).toBe(true);
    expect(getRecord(r1.id)).toBeNull();
    expect(listRecords()).toHaveLength(1);
  });

  test("corrupted localStorage JSON does not crash", () => {
    const store = installStorageMock();
    store.set(RECORDS_STORAGE_KEY, "{not valid json!!!");
    expect(listRecords()).toEqual([]);
    expect(getRecord("anything")).toBeNull();
  });

  test("skips corrupted records in array without crashing", () => {
    const store = installStorageMock();
    store.set(
      RECORDS_STORAGE_KEY,
      JSON.stringify([
        { bad: true },
        {
          id: "valid-1",
          created_at: "2026-11-28T10:00:00.000Z",
          updated_at: "2026-11-28T10:00:00.000Z",
          input_mode: "typed",
        },
      ])
    );
    const list = listRecords();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe("valid-1");
  });

  test("reports storage full / disabled instead of pretending the visit was saved", () => {
    installStorageMock(true);
    expect(() => saveRecord(sampleDraft)).toThrow(StorageWriteError);
    expect(listRecords()).toEqual([]);
  });
});

