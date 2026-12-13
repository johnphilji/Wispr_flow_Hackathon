import { expect, test } from "vitest";
import { savedWord } from "../SyncStatus";

test("the message after saving never claims more than is true", () => {
  const on = { user: true, online: true, trouble: false };
  expect(savedWord("synced", on)).toBe("Saved on this phone and in the cloud.");
  expect(savedWord("pending", on)).toMatch(/Sending/);
  expect(savedWord("pending", { ...on, online: false })).toMatch(/when the internet is back/);
  expect(savedWord("pending", { ...on, user: false })).toMatch(/Log in/);
  expect(savedWord("local_only", on)).toMatch(/demo data/);
  for (const s of ["failed", "conflict"]) expect(savedWord(s, on)).toMatch(/not in the cloud yet/);
  expect(savedWord("pending", { ...on, trouble: true })).toMatch(/not in the cloud yet/);
});
