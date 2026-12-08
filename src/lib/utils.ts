/**
 * Shared utility helpers
 */

import { toLocalISO } from "./dates";

export function generateId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase();
}

export function todayISO(): string {
  return toLocalISO(new Date());
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  try {
    const [y, m, d] = iso.split("-");
    const months = [
      "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${parseInt(d, 10)} ${months[parseInt(m, 10)]} ${y}`;
  } catch {
    return iso;
  }
}

export function formatSex(sex: "M" | "F" | "Other" | undefined): string {
  if (!sex) return "—";
  return sex === "M" ? "Purush (Male)" : sex === "F" ? "Mahila (Female)" : "Other";
}

export function inputModeLabel(mode: string): string {
  switch (mode) {
    case "microphone": return "Microphone";
    case "microphone_edited": return "Microphone (edited)";
    case "typed": return "Typed";
    case "simulated": return "Simulated input";
    default: return mode;
  }
}

