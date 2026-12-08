/**
 * Legacy /registers/<id> URLs redirect to the offline-friendly /registers/view?id=<id>.
 */

import { redirect } from "next/navigation";
import { recordHref } from "@/lib/routes";

export default function LegacyRegistersRedirect({ params }: { params: { id: string } }) {
  redirect(recordHref(decodeURIComponent(params.id)));
}
