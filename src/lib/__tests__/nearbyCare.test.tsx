// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CARE_SEARCH, NearbyCare } from "@/components/NearbyCare";
import { LANG_OPTIONS } from "../lang";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

test.each(LANG_OPTIONS.map((o) => o.code))("%s: each link is only a map search", (lang) => {
  render(<NearbyCare lang={lang} />);
  const links = screen.getAllByRole("link") as HTMLAnchorElement[];
  expect(links.map((a) => new URL(a.href).searchParams.get("query"))).toEqual(Object.values(CARE_SEARCH));
});

test("offline it says to call 108 and shows no dead links", () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  render(<NearbyCare lang="en" />);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(screen.getByRole("status").textContent).toContain("108");
});
