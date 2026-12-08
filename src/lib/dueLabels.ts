/**
 * dueLabels.ts – Localized labels for due-list items (shared by /due and the dashboard agenda).
 */

import { NO_RECENT_VISIT_DAYS, type DueBucket, type DueItem } from "./dueList";
import type { Translations } from "./i18n";

export function dueReason(item: DueItem, t: Translations): string {
  const d = t.ops.due;
  switch (item.kind) {
    case "hbnc":
      return item.hbnc_day !== undefined ? d.kindHbnc(item.hbnc_day) : item.title ?? d.kindFollowup;
    case "next_visit":
      return d.kindNextVisit;
    case "no_recent_visit":
      return d.kindNoRecentVisit(NO_RECENT_VISIT_DAYS);
    default:
      return item.title ?? d.kindFollowup;
  }
}

export function bucketBadge(bucket: DueBucket, t: Translations): { label: string; cls: string; dot: string } {
  const d = t.ops.due;
  switch (bucket) {
    case "overdue":
      return { label: d.bucketOverdue, cls: "badge badge-red", dot: "#D9534F" };
    case "today":
      return { label: d.bucketToday, cls: "badge badge-orange", dot: "#F2A33A" };
    case "week":
      return { label: d.bucketWeek, cls: "badge badge-amber", dot: "#E7C26A" };
    case "later":
      return { label: d.bucketLater, cls: "badge badge-teal", dot: "#34B899" };
    default:
      return { label: d.bucketNoDate, cls: "badge badge-grey", dot: "#9CACA6" };
  }
}

export const BUCKET_ACCENT: Record<DueBucket, string> = {
  overdue: "accent-overdue",
  today: "accent-today",
  week: "accent-week",
  later: "accent-later",
  no_date: "accent-none",
};
