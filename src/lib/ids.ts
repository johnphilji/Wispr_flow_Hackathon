/** ids.ts – Every household, visit and follow-up gets a UUID on the device, before any sync. */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(id: string): boolean {
  return UUID_RE.test(id);
}

function format(bytes: ArrayLike<number>, version: number): string {
  const b = Array.from(bytes).slice(0, 16);
  b[6] = (b[6] & 0x0f) | (version << 4);
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Random UUID. `crypto.randomUUID` is missing on plain http:// (e.g. a phone on the LAN). */
export function newId(): string {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto.getRandomValues === "function") {
      return format(crypto.getRandomValues(new Uint8Array(16)), 4);
    }
  }
  return format(
    Array.from({ length: 16 }, () => Math.floor(Math.random() * 256)),
    4
  );
}

/**
 * Same input, same UUID. Old ids ("rec-…") are mapped with this, so migrating or restoring the
 * same data twice never creates a second copy. UUIDs and demo ids pass through unchanged.
 */
export function stableId(id: string): string {
  if (isUuid(id) || id.startsWith("demo-")) return id;
  const bytes: number[] = [];
  for (let word = 0; word < 4; word++) {
    let h = 0x811c9dc5 ^ Math.imul(word + 1, 0x9e3779b1);
    for (let i = 0; i < id.length; i++) {
      h = Math.imul(h ^ id.charCodeAt(i), 0x01000193);
      h ^= h >>> 13;
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h ^= h >>> 15;
    bytes.push((h >>> 24) & 255, (h >>> 16) & 255, (h >>> 8) & 255, h & 255);
  }
  return format(bytes, 8);
}
