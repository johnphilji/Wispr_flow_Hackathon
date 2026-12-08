/**
 * avatarTone.ts – Stable, friendly avatar colours per name so households are recognisable at a glance.
 */

const TONES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: "#E3EAF5", fg: "#1B3B6F" }, // indigo
  { bg: "#FBEBD7", fg: "#8A4A00" }, // saffron
  { bg: "#F3E3E8", fg: "#8C2F4B" }, // rose
  { bg: "#E6E8EC", fg: "#3A4352" }, // slate
  { bg: "#F4E6DC", fg: "#8A4123" }, // clay
  { bg: "#E9E5F2", fg: "#4F3F7A" }, // violet-grey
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
