/**
 * hbnc.ts – Home-Based Newborn Care (HBNC) visit schedule.
 *
 * Under the national HBNC programme, ASHAs make home visits after a birth:
 *   - institutional delivery: days 3, 7, 14, 21, 28 and 42
 *   - home delivery:          days 1, 3, 7, 14, 21, 28 and 42
 *
 * This module only computes calendar dates from a delivery date the worker enters
 * explicitly. It gives no clinical advice and never infers a delivery from speech.
 * Workers should confirm the schedule with their ANM / block guidance.
 */

import { transact } from "./db/localStore";
import type { DeliveryPlace, FollowUpAction } from "./types";
import { addDaysISO } from "./dates";
import { createFollowUp } from "./followups";
import { updateHousehold } from "./households";

export const HBNC_DAYS: Record<DeliveryPlace, readonly number[]> = {
  institutional: [3, 7, 14, 21, 28, 42],
  home: [1, 3, 7, 14, 21, 28, 42],
};

export interface HbncVisit {
  day: number;
  due_date: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date in YYYY-MM-DD form that is not after `todayIso`. */
export function isValidDeliveryDate(iso: string, todayIso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return false;
  return iso <= todayIso;
}

/** Calendar dates for each HBNC visit after `deliveryDate`. */
export function buildHbncSchedule(deliveryDate: string, place: DeliveryPlace): HbncVisit[] {
  return HBNC_DAYS[place].map((day) => ({ day, due_date: addDaysISO(deliveryDate, day) }));
}

/**
 * Record a delivery on the household and create one pending follow-up per HBNC visit.
 * Visits whose date has already passed by more than `skipPastDays` are skipped (a delivery
 * logged late should not flood the due list with long-overdue items). Re-running is safe:
 * createFollowUp de-duplicates identical pending follow-ups.
 */
export async function scheduleHbncVisits(input: {
  householdId: string;
  deliveryDate: string;
  place: DeliveryPlace;
  todayIso: string;
  titleFor: (day: number) => string;
  skipPastDays?: number;
}): Promise<{ created: FollowUpAction[]; skipped: HbncVisit[] }> {
  const { householdId, deliveryDate, place, todayIso, titleFor } = input;
  if (!isValidDeliveryDate(deliveryDate, todayIso)) {
    throw new RangeError("Delivery date must be a valid date that is not in the future");
  }
  const skipBefore = addDaysISO(todayIso, -(input.skipPastDays ?? 7));

  const created: FollowUpAction[] = [];
  const skipped: HbncVisit[] = [];
  const save = () => {
    updateHousehold(householdId, { delivery_date: deliveryDate, delivery_place: place });

    for (const visit of buildHbncSchedule(deliveryDate, place)) {
      if (visit.due_date < skipBefore) {
        skipped.push(visit);
        continue;
      }
      created.push(
        createFollowUp({
          household_id: householdId,
          title: titleFor(visit.day),
          due_date: visit.due_date,
          due_date_raw: `day ${visit.day}`,
          date_ambiguous: false,
          kind: "hbnc",
          hbnc_day: visit.day,
        })
      );
    }
  };
  // Delivery date and all its visits are saved together or not at all.
  await transact(save);
  return { created, skipped };
}
