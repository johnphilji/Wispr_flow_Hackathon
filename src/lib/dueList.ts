/**
 * dueList.ts – "Aaj kiske ghar jaana hai?" Builds an ASHA's visit worklist from local data.
 *
 * Sources (all recorded facts):
 *   1. Pending follow-ups (including auto-scheduled HBNC newborn visits).
 *   2. A confirmed record's next-visit date that has no matching follow-up and no later visit.
 *   0. Households past a referral limit (see clinical/referralRules.ts) with nothing else planned.
 *   3. Households with no visit recorded in the last NO_RECENT_VISIT_DAYS days and nothing pending.
 *
 * Items are bucketed (overdue / today / this week / later / no date) and can be grouped by
 * village so the worker can plan a walking route.
 */

import type { FollowUpAction, HouseholdProfile, VisitRecord } from "./types";
import { addDaysISO } from "./dates";
import type { Priority } from "./clinical/referralRules";

export const NO_RECENT_VISIT_DAYS = 30;

export type DueKind = "followup" | "next_visit" | "hbnc" | "no_recent_visit" | "referral_limit";
export type DueBucket = "overdue" | "today" | "week" | "later" | "no_date";

export const BUCKET_ORDER: readonly DueBucket[] = ["overdue", "today", "week", "later", "no_date"];

export interface DueItem {
  key: string;
  household_id: string;
  household_name: string;
  village?: string;
  is_demo: boolean;
  kind: DueKind;
  /** Follow-up title, or undefined for derived items (UI supplies localized text). */
  title?: string;
  due_date?: string;
  bucket: DueBucket;
  follow_up_id?: string;
  hbnc_day?: number;
  /** Most recent recorded visit date for the household, if any. */
  last_visit_date?: string;
  /** A referral limit was crossed and nobody has confirmed yet that the person was seen. */
  priority?: Priority;
}

export interface VillageGroup {
  village: string | null;
  items: DueItem[];
}

function recordVisitDate(r: VisitRecord): string | undefined {
  return r.values?.visit_date ?? r.visit_date ?? r.created_at?.slice(0, 10);
}

function recordNextVisit(r: VisitRecord): string | undefined {
  return r.values?.next_visit ?? r.next_visit_date;
}

export function bucketFor(dueDate: string | undefined, todayIso: string): DueBucket {
  if (!dueDate) return "no_date";
  if (dueDate < todayIso) return "overdue";
  if (dueDate === todayIso) return "today";
  if (dueDate <= addDaysISO(todayIso, 6)) return "week";
  return "later";
}

export function buildDueList(input: {
  households: HouseholdProfile[];
  records: VisitRecord[];
  followUps: FollowUpAction[];
  todayIso: string;
  priorities?: Map<string, Priority>;
}): DueItem[] {
  const { households, records, followUps, todayIso } = input;
  const householdById = new Map(households.map((h) => [h.id, h]));

  // Records grouped by household, newest visit first.
  const recordsByHousehold = new Map<string, VisitRecord[]>();
  for (const r of records) {
    if (!r.household_id || r.confirmed === false) continue;
    const list = recordsByHousehold.get(r.household_id) ?? [];
    list.push(r);
    recordsByHousehold.set(r.household_id, list);
  }
  for (const list of Array.from(recordsByHousehold.values())) {
    list.sort((a, b) => (recordVisitDate(b) ?? "").localeCompare(recordVisitDate(a) ?? ""));
  }

  const items: DueItem[] = [];
  const householdsWithPending = new Set<string>();

  const base = (h: HouseholdProfile) => {
    const last = recordsByHousehold.get(h.id)?.[0];
    return {
      household_id: h.id,
      household_name: h.name,
      village: h.village?.trim() || undefined,
      is_demo: h.is_demo === true,
      last_visit_date: last ? recordVisitDate(last) : undefined,
      ...(input.priorities?.has(h.id) ? { priority: input.priorities.get(h.id) } : {}),
    };
  };

  // 1. Pending follow-ups
  for (const fu of followUps) {
    if (fu.status !== "pending") continue;
    const h = householdById.get(fu.household_id);
    if (!h) continue;
    householdsWithPending.add(h.id);
    items.push({
      ...base(h),
      key: `fu:${fu.id}`,
      kind: fu.kind === "hbnc" ? "hbnc" : fu.fieldRef === "next_visit" ? "next_visit" : "followup",
      title: fu.title,
      due_date: fu.due_date,
      bucket: bucketFor(fu.due_date, todayIso),
      follow_up_id: fu.id,
      hbnc_day: fu.hbnc_day,
    });
  }

  // 2. Next-visit dates from the latest record that no follow-up already covers
  for (const h of households) {
    const latest = recordsByHousehold.get(h.id)?.[0];
    if (!latest) continue;
    const next = recordNextVisit(latest);
    if (!next) continue;
    const covered = followUps.some(
      (f) => f.household_id === h.id && f.due_date === next
    );
    if (covered) continue;
    householdsWithPending.add(h.id);
    items.push({
      ...base(h),
      key: `nv:${latest.id}`,
      kind: "next_visit",
      due_date: next,
      bucket: bucketFor(next, todayIso),
    });
  }

  for (const h of households) {
    if (!input.priorities?.has(h.id) || householdsWithPending.has(h.id)) continue;
    householdsWithPending.add(h.id);
    items.push({ ...base(h), key: `limit:${h.id}`, kind: "referral_limit", due_date: todayIso, bucket: "today" });
  }

  // 3. No visit for a long time and nothing scheduled
  const staleCutoff = addDaysISO(todayIso, -NO_RECENT_VISIT_DAYS);
  for (const h of households) {
    if (householdsWithPending.has(h.id)) continue;
    const latest = recordsByHousehold.get(h.id)?.[0];
    const last = latest ? recordVisitDate(latest) : undefined;
    if (!last || last > staleCutoff) continue;
    items.push({
      ...base(h),
      key: `stale:${h.id}`,
      kind: "no_recent_visit",
      bucket: "no_date",
    });
  }

  return items.sort((a, b) => {
    const bo = BUCKET_ORDER.indexOf(a.bucket) - BUCKET_ORDER.indexOf(b.bucket);
    if (bo !== 0) return bo;
    const da = (a.due_date ?? "").localeCompare(b.due_date ?? "");
    if (da !== 0) return da;
    return a.household_name.localeCompare(b.household_name);
  });
}

/** One item per household past a referral limit, most urgent first, whenever its visit is due. */
export function priorityItems(items: DueItem[]): DueItem[] {
  const seen = new Set<string>();
  const first = items.filter((i) => i.priority && !seen.has(i.household_id) && seen.add(i.household_id));
  const rank = (i: DueItem) => (i.priority!.level === "refer_now" ? 0 : 2) + (i.priority!.referred ? 1 : 0);
  return first.sort((a, b) => rank(a) - rank(b));
}

export function countByBucket(items: DueItem[]): Record<DueBucket, number> {
  const counts: Record<DueBucket, number> = { overdue: 0, today: 0, week: 0, later: 0, no_date: 0 };
  for (const it of items) counts[it.bucket]++;
  return counts;
}

/** Group items by village (alphabetical), with items lacking a village last. Order within a group is kept. */
export function groupByVillage(items: DueItem[]): VillageGroup[] {
  const map = new Map<string, DueItem[]>();
  const none: DueItem[] = [];
  for (const it of items) {
    if (!it.village) {
      none.push(it);
      continue;
    }
    const key = it.village;
    const list = map.get(key) ?? [];
    list.push(it);
    map.set(key, list);
  }
  const groups: VillageGroup[] = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([village, list]) => ({ village, items: list }));
  if (none.length) groups.push({ village: null, items: none });
  return groups;
}
