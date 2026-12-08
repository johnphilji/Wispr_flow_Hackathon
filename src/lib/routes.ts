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
