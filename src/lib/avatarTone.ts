/**
 * avatarTone.ts – Stable, friendly avatar colours per name so households are recognisable at a glance.
 */

const TONES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: "#D4F4ED", fg: "#0D5A51" }, // mint
  { bg: "#FDEFD9", fg: "#8A4E05" }, // marigold
  { bg: "#E5EFF8", fg: "#2D5F8C" }, // sky
  { bg: "#EEE8F6", fg: "#5E4389" }, // plum
  { bg: "#FBE5D6", fg: "#9A4523" }, // terracotta
  { bg: "#E8F3D8", fg: "#47672A" }, // leaf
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
