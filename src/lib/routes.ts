/**
 * routes.ts – Canonical in-app URLs.
 *
 * Detail pages use a query string (`/households/view?id=…`) instead of a dynamic path segment
 * so that one cached page serves every household/record offline (see public/sw.js).
 */

export function householdHref(id: string): string {
  return `/households/view?id=${encodeURIComponent(id)}`;
}

export function recordHref(id: string): string {
  return `/registers/view?id=${encodeURIComponent(id)}`;
}

/** The voice form for a programme; without a form, the chooser. */
export function recordFormHref(form?: string, householdId?: string): string {
  const q = new URLSearchParams();
  if (form) q.set("form", form);
  if (householdId) q.set("householdId", householdId);
  const query = q.toString();
  return query ? `/record?${query}` : "/record";
}

export function referralSlipHref(id: string): string {
  return `/referrals/slip?id=${encodeURIComponent(id)}`;
}
