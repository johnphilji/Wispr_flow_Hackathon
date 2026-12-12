/** worklist.ts – The due list as every screen and the Voice Guide see it: from this phone, with priorities. */

import { listActivities } from "./activities";
import { householdPriorities } from "./clinical/referralRules";
import { todayISO } from "./dates";
import { buildDueList, type DueItem } from "./dueList";
import { listFollowUps } from "./followups";
import { listHouseholds } from "./households";
import { listReferrals } from "./referrals";
import { listRecords } from "./storage";

export function currentWorklist(): DueItem[] {
  const records = listRecords();
  return buildDueList({
    households: listHouseholds(),
    records,
    followUps: listFollowUps(),
    todayIso: todayISO(),
    priorities: householdPriorities({ records, activities: listActivities(), referrals: listReferrals() }),
  });
}
