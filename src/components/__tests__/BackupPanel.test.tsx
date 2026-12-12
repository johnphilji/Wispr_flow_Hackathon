// @vitest-environment jsdom
/** Restore must be previewed and, for "replace", explicitly confirmed before anything changes. */

import React from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BackupPanel } from "../BackupPanel";
import { createBackup, serializeBackup } from "@/lib/backup";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { findOrCreateHousehold, listHouseholds } from "@/lib/households";
import { getTranslations } from "@/lib/i18n";

const t = getTranslations("hi");
const b = t.ops.backup;
const k = t.finale.bak;

beforeEach(() => {
  localStorage.clear();
  seedDemoDataIfNeeded();
});
afterEach(cleanup);

async function choose(text: string) {
  const file = new File([text], "backup.json", { type: "application/json" });
  file.text = () => Promise.resolve(text); // jsdom has no File.text()
  fireEvent.change(screen.getByLabelText(b.chooseFileBtn), { target: { files: [file] } });
}

test("replace stays blocked until it is ticked; choosing a file changes nothing", async () => {
  const backup = serializeBackup(createBackup());
  findOrCreateHousehold("Rekha Bai");
  render(<BackupPanel />);
  await choose(backup);
  await waitFor(() => screen.getByText(k.valid, { exact: false }));
  expect(listHouseholds()).toHaveLength(4);

  fireEvent.click(screen.getByLabelText(b.modeReplace));
  const restore = screen.getByRole("button", { name: b.restoreBtn }) as HTMLButtonElement;
  expect(restore.disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(k.confirmReplace));
  expect(restore.disabled).toBe(false);
  // Changing the mode withdraws the confirmation
  fireEvent.click(screen.getByLabelText(b.modeMerge));
  fireEvent.click(screen.getByLabelText(b.modeReplace));
  expect(restore.disabled).toBe(true);

  fireEvent.click(screen.getByLabelText(k.confirmReplace));
  fireEvent.click(restore);
  expect(listHouseholds()).toHaveLength(3);
});

test("a file that is not a backup is refused with a plain message", async () => {
  render(<BackupPanel />);
  await choose("{ not json");
  await waitFor(() => screen.getByText(b.errInvalidJson));
  expect(listHouseholds()).toHaveLength(3);
});

test("demo reset asks first", async () => {
  render(<BackupPanel />);
  fireEvent.click(screen.getByRole("button", { name: k.demoBtn }));
  expect(screen.getByText(k.demoConfirm(0))).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: k.demoYes }));
  await waitFor(() => screen.getByText(k.demoDone));
});
