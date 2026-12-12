/** worker.ts – What the worker wants printed on a referral slip. Kept on this phone only. */

export interface WorkerDetails {
  name: string;
  id: string;
  facility: string;
}

const KEY = "asha.worker.v1";
const EMPTY: WorkerDetails = { name: "", id: "", facility: "" };

export function getWorker(): WorkerDetails {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<WorkerDetails> | null;
    const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 80) : "");
    return raw ? { name: text(raw.name), id: text(raw.id), facility: text(raw.facility) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function setWorker(w: WorkerDetails): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(w));
  } catch {
    // Asked again next time
  }
}

export function forgetWorker(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to forget
  }
}
