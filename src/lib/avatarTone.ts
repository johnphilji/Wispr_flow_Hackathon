/**
 * avatarTone.ts – Stable, theme-adaptive avatar colours per name via CSS variables.
 */

const TONES: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: "var(--av-0-bg)", fg: "var(--av-0-fg)" },
  { bg: "var(--av-1-bg)", fg: "var(--av-1-fg)" },
  { bg: "var(--av-2-bg)", fg: "var(--av-2-fg)" },
  { bg: "var(--av-3-bg)", fg: "var(--av-3-fg)" },
  { bg: "var(--av-4-bg)", fg: "var(--av-4-fg)" },
  { bg: "var(--av-5-bg)", fg: "var(--av-5-fg)" },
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
