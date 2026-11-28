/**
 * Unit tests for pure record projections (src/lib/record.ts).
 */

import { describe, test, expect } from "vitest";
import { toRegisterRow, toDigitalRecord } from "../record";
import type { VisitRecord } from "../types";

const baseRecord: VisitRecord = {
  id: "12345678-abcd-4000-8000-000000000001",
  created_at: "2026-11-28T06:00:00.000Z",
  updated_at: "2026-11-28T06:00:00.000Z",
  input_mode: "simulated",
  values: {
    woman_name: "Sunita",
    pregnancy_month: 7,
    weight_kg: 54,
    iron_given: true,
    hemoglobin: "not_recorded",
    next_visit: "2026-12-05",
    visit_date: "2026-11-28",
  },
  meta: {
    woman_name: { status: "confirmed", source_phrase: "Sunita ke ghar" },
    pregnancy_month: { status: "extracted", source_phrase: "Saatva mahina" },
    weight_kg: { status: "extracted", source_phrase: "54 kilo" },
    iron_given: { status: "extracted", source_phrase: "Iron ki goli di hai" },
    hemoglobin: { status: "not_recorded" },
    next_visit: { status: "confirmed", source_phrase: "Agle hafte" },
    blood_pressure: { status: "missing" },
    visit_date: { status: "confirmed" },
  },
};

describe("record projections", () => {
  test("both projections match the same VisitRecord and show 'Not recorded'", () => {
    const reg = toRegisterRow(baseRecord);
    const dig = toDigitalRecord(baseRecord);

    expect(reg.shortId).toBe("12345678");
    expect(dig.shortId).toBe("12345678");
    expect(reg.beneficiary).toBe("Sunita");
    expect(reg.weightKg).toBe("54 kg");
    expect(reg.ironTablets).toBe("Yes");
    expect(reg.hemoglobin).toBe("Not recorded");
    expect(reg.bp).toBe("—");
    expect(reg.isSimulated).toBe(true);

    const digWeight = dig.fields.find((f) => f.key === "weight_kg");
    const digHb = dig.fields.find((f) => f.key === "hemoglobin");
    expect(digWeight?.displayValue).toBe("54 kg");
    expect(digHb?.displayValue).toBe("Not recorded");
    expect(digHb?.status).toBe("not_recorded");
  });

  test("editing weight updates both projections at once", () => {
    const edited: VisitRecord = {
      ...baseRecord,
      values: { ...baseRecord.values, weight_kg: 58.5 },
      meta: {
        ...baseRecord.meta,
        weight_kg: { status: "confirmed", source_phrase: "58.5 kilo" },
      },
    };

    const reg = toRegisterRow(edited);
    const dig = toDigitalRecord(edited);

    expect(reg.weightKg).toBe("58.5 kg");
    expect(dig.fields.find((f) => f.key === "weight_kg")?.displayValue).toBe(
      "58.5 kg"
    );
  });

  test("handles record with no optional fields and very long names", () => {
    const minimal: VisitRecord = {
      id: "abcdef12-0000-0000-0000-000000000002",
      created_at: "2026-11-28T06:00:00.000Z",
      updated_at: "2026-11-28T06:00:00.000Z",
      input_mode: "typed",
      values: {
        woman_name: "Shrimati Suryakumari Devi Vishwakarma",
        visit_date: "2026-11-28",
      },
      meta: {
        woman_name: { status: "confirmed" },
        pregnancy_month: { status: "missing" },
        weight_kg: { status: "missing" },
        iron_given: { status: "missing" },
        hemoglobin: { status: "missing" },
        next_visit: { status: "missing" },
        blood_pressure: { status: "missing" },
        visit_date: { status: "confirmed" },
      },
    };

    const reg = toRegisterRow(minimal);
    expect(reg.beneficiary).toBe("Shrimati Suryakumari Devi Vishwakarma");
    expect(reg.pregnancyMonth).toBe("—");
    expect(reg.weightKg).toBe("—");
    expect(reg.isSimulated).toBe(false);
  });
});

