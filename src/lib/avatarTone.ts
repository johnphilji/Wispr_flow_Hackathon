/**
 * avatarTone.ts – Stable, friendly avatar colours per name so households are recognisable at a glance.
 */

const TONES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: "#16213A", fg: "#8AB4FF" }, // blue
  { bg: "#2A160D", fg: "#FF9A6B" }, // orange
  { bg: "#2A1420", fg: "#F49AC1" }, // rose
  { bg: "#1F1F24", fg: "#C9C9D1" }, // graphite
  { bg: "#2A1A12", fg: "#E8A47A" }, // clay
  { bg: "#1F1B2E", fg: "#C4B5FD" }, // violet
];

export function avatarTone(name: string): { bg: string; fg: string } {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
