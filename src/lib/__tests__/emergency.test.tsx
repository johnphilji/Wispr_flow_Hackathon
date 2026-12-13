// @vitest-environment jsdom
/** /sos: a message that is always ready, numbers that stay on the phone, and the glossary. */

import React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanPhone, findPlace, getContacts, saveContacts, smsHref, sosMessage } from "../emergency";
import { findTerms, GLOSSARY } from "../glossary";
import { parseGuideCommand } from "../guide/commands";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("location SMS", () => {
  const at = { lat: 18.520431, lng: 73.856744, accuracy: 14.4 };
  test("carries the position and its accuracy", () => {
    expect(sosMessage("Help.", at, "none")).toBe("Help. https://maps.google.com/?q=18.52043,73.85674 (±14 m)");
  });
  test("is still ready with no position and no saved number", () => {
    expect(smsHref(undefined, sosMessage("Help.", null, "I am at:"))).toBe("sms:?body=Help.%20I%20am%20at%3A");
  });
  test("iPhone needs a different joiner", () => {
    expect(smsHref("98", "a", "iPhone")).toBe("sms:98&body=a");
  });
  test("a refused or missing GPS gives no position, not a wrong one", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (_: unknown, no: () => void) => no() } });
    expect(await findPlace()).toBeNull();
    vi.stubGlobal("navigator", {});
    expect(await findPlace()).toBeNull();
  });
});

test("only phone numbers are kept", () => {
  expect(cleanPhone("+91 98765-43210")).toBe("+919876543210");
  expect(cleanPhone("javascript:1234")).toBeNull();
  expect(cleanPhone("12")).toBeNull();
  saveContacts({ anm: "9876543210" });
  expect(getContacts()).toEqual({ anm: "9876543210" });
  localStorage.setItem("asha.contacts.v1", '{"anm":{"x":1},"phc":"abc"}');
  expect(getContacts()).toEqual({});
});

describe("glossary", () => {
  test.each([["ANC ka matlab kya hai", "ANC"], ["एएनसी का मतलब", "ANC"], ["what is the meaning of B P", "BP"], ["hemoglobin", "Hb"], ["ओ आर एस", "ORS"]])("%s", (q, term) => {
    const r = findTerms(q);
    expect(r.exact).toBe(true);
    expect(r.hits[0].term).toBe(term);
  });
  test("every term is explained in every language", () => {
    for (const g of GLOSSARY) for (const m of Object.values(g.means)) expect(m.length).toBeGreaterThan(8);
  });
  test("an unknown word finds nothing", () => expect(findTerms("xyzzy").hits).toEqual([]));
});

test.each(["emergency", "SOS kholo", "ambulance", "इमरजेंसी", "रुग्णवाहिका", "shabdkosh kholo"])("voice opens it: %s", (said) => {
  expect(parseGuideCommand(said)).toEqual({ kind: "page", page: "sos" });
});

test("the family page cannot reach household records", async () => {
  const { readFileSync } = await import("node:fs");
  for (const f of ["src/app/citizen/page.tsx", "src/components/HealthGuide.tsx", "src/components/NearbyCare.tsx"]) {
    expect(readFileSync(f, "utf8")).not.toMatch(/from ".*\/(?:households|storage|followups|referrals|worklist|localStore|localData)"/);
  }
});

test.each([["bukhar", "Fever"], ["ज्वर", "Fever"], ["khoon ki kami", "Anaemia"], ["sugar", "Diabetes"], ["आयुष्मान", "PM-JAY"], ["jssk ka matlab", "JSSK"]])("finds %s", (q, term) => {
  expect(findTerms(q).hits[0]?.term).toBe(term);
});
