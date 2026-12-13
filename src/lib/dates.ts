/**
 * dates.ts – Local date helpers (ISO YYYY-MM-DD and display dd MMM yyyy).
 * Uses local calendar fields rather than UTC to avoid off-by-one-day shifts.
 */

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Format a local Date object as YYYY-MM-DD. */
export function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Today's local date as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return toLocalISO(now);
}

/** Add `days` to a YYYY-MM-DD local date and return YYYY-MM-DD. */
export function addDaysISO(baseISO: string, days: number): string {
  const [yStr, mStr, dStr] = baseISO.split("-");
  const date = new Date(
    parseInt(yStr, 10),
    parseInt(mStr, 10) - 1,
    parseInt(dStr, 10)
  );
  date.setDate(date.getDate() + days);
  return toLocalISO(date);
}

/** Month names in the language chosen on this phone; English until one is chosen. */
const MONTHS_IN: Record<string, string[]> = {
  hi: "जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split(" "),
  mr: "जानेवारी फेब्रुवारी मार्च एप्रिल मे जून जुलै ऑगस्ट सप्टेंबर ऑक्टोबर नोव्हेंबर डिसेंबर".split(" "),
  kn: "ಜನವರಿ ಫೆಬ್ರವರಿ ಮಾರ್ಚ್ ಏಪ್ರಿಲ್ ಮೇ ಜೂನ್ ಜುಲೈ ಆಗಸ್ಟ್ ಸೆಪ್ಟೆಂಬರ್ ಅಕ್ಟೋಬರ್ ನವೆಂಬರ್ ಡಿಸೆಂಬರ್".split(" "),
};
function shownMonth(index: number): string | undefined {
  try {
    return MONTHS_IN[localStorage.getItem("asha.lang") ?? ""]?.[index];
  } catch {
    return undefined;
  }
}

/** Format YYYY-MM-DD as "dd MMM yyyy" (e.g. "28 Nov 2026"). */
export function formatDisplayDate(iso: string | undefined): string {
  if (!iso) return "—";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const y = parts[0];
  const mIdx = parseInt(parts[1], 10) - 1;
  const d = parts[2].padStart(2, "0");
  const month = MONTH_NAMES[mIdx];
  if (!month) return iso;
  return `${d} ${shownMonth(mIdx) ?? month} ${y}`;
}

/** Today's local date formatted as "dd MMM yyyy". */
export function todayDisplay(now: Date = new Date()): string {
  return formatDisplayDate(todayISO(now));
}

