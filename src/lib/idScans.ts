/**
 * idScans.ts – Card photos waiting to be read, and the members whose spelling is still to be checked.
 * A photo holds only the uncovered part, stays in this phone's database (no backup, no sync), and is
 * erased when the member is checked or after MAX_DAYS, whichever is first.
 */

import { cleanIdResult, type IdPerson } from "./ai/idCard";
import { todayISO } from "./dates";
import { companionSaved, getDb, StorageWriteError } from "./db/localStore";
import { deleteMember, getMember, listMembers, updateMember } from "./members";
import type { MemberProfile } from "./types";
import { isVillageMode } from "./villageMode";

const MAX_DAYS = 7;
const READY = "asha.id_scan.v1";

export const needsCheck = (m: MemberProfile): boolean => m.check_status === "pending_review" || m.check_status === "pending_photo";
export const membersToCheck = (): MemberProfile[] => listMembers().filter(needsCheck);

export async function keepPhoto(memberId: string, image: string): Promise<void> {
  const db = getDb();
  if (!db) throw new StorageWriteError("no database for the photo");
  await db.idScans.put({ member_id: memberId, image, captured_at: new Date().toISOString() });
}
export async function getPhoto(memberId: string): Promise<string | null> {
  return (await getDb()?.idScans.get(memberId))?.image ?? null;
}
export async function erasePhoto(memberId: string): Promise<void> {
  await getDb()?.idScans.delete(memberId);
}

/** Old photos, and photos of members that no longer wait for one. */
export async function eraseOldPhotos(now = Date.now()): Promise<void> {
  const db = getDb();
  if (!db) return;
  for (const s of await db.idScans.toArray()) {
    const member = getMember(s.member_id);
    const old = now - Date.parse(s.captured_at) > MAX_DAYS * 86_400_000;
    if (!old && member?.check_status === "pending_photo") continue;
    await db.idScans.delete(s.member_id);
    if (member?.check_status === "pending_photo") updateMember(member.id, { check_status: "pending_review" });
  }
}

/** Finish a check. The photo goes only after the member is safely saved. */
export async function finishCheck(memberId: string, how: "verified_id" | "verified_manual", patch: Partial<IdPerson> = {}): Promise<void> {
  const before = getMember(memberId);
  if (!before) return erasePhoto(memberId);
  updateMember(memberId, {
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.age !== undefined ? { age: patch.age, birth_date: patch.birth_date } : {}),
    ...(patch.sex ? { sex: patch.sex } : {}),
    check_status: how,
    checked_at: new Date().toISOString(),
    first_written_name: patch.name && patch.name !== before.name ? before.name : before.first_written_name,
  });
  await companionSaved();
  await erasePhoto(memberId);
}

export async function removeUnchecked(memberId: string): Promise<void> {
  deleteMember(memberId);
  await companionSaved();
  await erasePhoto(memberId);
}

/** Whether this installation can read cards; remembered, so a photo is only offered offline if it can be read later. */
export function scanKnownReady(): boolean {
  try {
    return localStorage.getItem(READY) === "1";
  } catch {
    return false;
  }
}

async function post(body: object, ms: number): Promise<{ ready?: boolean; person?: unknown } | null> {
  if (typeof navigator === "undefined" || !navigator.onLine || isVillageMode()) return null;
  try {
    const res = await fetch("/api/ai/id-ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(ms),
    });
    return await res.json();
  } catch {
    return null;
  }
}

export async function scanReady(): Promise<boolean> {
  const r = await post({ check: true }, 2500);
  if (r) {
    try {
      if (r.ready) localStorage.setItem(READY, "1");
      else localStorage.removeItem(READY);
    } catch {
      // Asked again next time
    }
  }
  return r?.ready === true;
}

export async function readCard(image: string): Promise<IdPerson | null> {
  const r = await post({ image }, 15_000);
  const p = r?.person as IdPerson | null | undefined;
  // Checked again here: nothing but these fields may reach the phone's records.
  return p
    ? cleanIdResult(
        { fullName: p.name, dateOfBirth: p.birth_date, yearOfBirth: p.birth_year, gender: p.sex === "F" ? "female" : p.sex === "M" ? "male" : p.sex ? "other" : null },
        todayISO()
      )
    : null;
}
