/**
 * Legacy /households/<id> URLs redirect to the offline-friendly /households/view?id=<id>.
 */

import { redirect } from "next/navigation";
import { householdHref } from "@/lib/routes";

export default function LegacyHouseholdsRedirect({ params }: { params: { id: string } }) {
  redirect(householdHref(decodeURIComponent(params.id)));
}
