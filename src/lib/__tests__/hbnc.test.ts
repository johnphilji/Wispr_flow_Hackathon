/**
 * HBNC newborn visit schedule: dates, validation, follow-up creation and de-duplication.
 */

import { beforeEach, describe, expect, test } from "vitest";
import { installMockStorage } from "./testStorage";
import { buildHbncSchedule, isValidDeliveryDate, scheduleHbncVisits } from "../hbnc";
import { findOrCreateHousehold, getHousehold } from "../households";
import { listFollowUps } from "../followups";

describe("buildHbncSchedule", () => {
  test("institutional delivery: days 3, 7, 14, 21, 28, 42", () => {
    const s = buildHbncSchedule("2026-12-01", "institutional");
    expect(s.map((v) => v.day)).toEqual([3, 7, 14, 21, 28, 42]);
    expect(s[0].due_date).toBe("2026-12-04");
    expect(s[5].due_date).toBe("2027-01-12");
  });

  test("home delivery adds a day-1 visit", () => {
    const s = buildHbncSchedule("2026-02-28", "home");
    expect(s.map((v) => v.day)).toEqual([1, 3, 7, 14, 21, 28, 42]);
    expect(s[0].due_date).toBe("2026-03-01");
  });
});

describe("isValidDeliveryDate", () => {
  test("rejects future, malformed and impossible dates", () => {
    expect(isValidDeliveryDate("2026-12-08", "2026-12-08")).toBe(true);
    expect(isValidDeliveryDate("2026-12-09", "2026-12-08")).toBe(false);
    expect(isValidDeliveryDate("2026-02-30", "2026-12-08")).toBe(false);
    expect(isValidDeliveryDate("08/12/2026", "2026-12-08")).toBe(false);
  });
});

describe("scheduleHbncVisits", () => {
  beforeEach(() => {
    installMockStorage();
  });

  test("records the delivery and creates tagged follow-ups, skipping long-past visits", async () => {
    const h = findOrCreateHousehold("Pooja", { village: "Rampur" });
    const { created, skipped } = await scheduleHbncVisits({
      householdId: h.id,
      deliveryDate: "2026-11-20",
      place: "institutional",
      todayIso: "2026-12-08",
      titleFor: (d) => `HBNC day ${d}`,
    });
    // Day 3 (11-23) and day 7 (11-27) are >7 days past → skipped; day 14 (12-04) is kept.
    expect(skipped.map((v) => v.day)).toEqual([3, 7]);
    expect(created.map((f) => f.hbnc_day)).toEqual([14, 21, 28, 42]);
    expect(created.every((f) => f.kind === "hbnc" && f.status === "pending")).toBe(true);
    expect(getHousehold(h.id)).toMatchObject({ delivery_date: "2026-11-20", delivery_place: "institutional" });
  });

  test("is idempotent – re-running does not duplicate pending visits", async () => {
    const h = findOrCreateHousehold("Kamla");
    const args = {
      householdId: h.id,
      deliveryDate: "2026-12-08",
      place: "home" as const,
      todayIso: "2026-12-08",
      titleFor: (d: number) => `HBNC day ${d}`,
    };
    await scheduleHbncVisits(args);
    await scheduleHbncVisits(args);
    expect(listFollowUps(h.id)).toHaveLength(7);
  });

  test("refuses a future delivery date", async () => {
    const h = findOrCreateHousehold("Sunita");
    await expect(
      scheduleHbncVisits({
        householdId: h.id,
        deliveryDate: "2026-12-09",
        place: "home",
        todayIso: "2026-12-08",
        titleFor: (d) => `d${d}`,
      })
    ).rejects.toThrow(RangeError);
    expect(listFollowUps(h.id)).toHaveLength(0);
  });
});
