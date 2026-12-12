/**
 * nameMatch.ts – Matches a spoken name to saved households.
 *
 * hi-IN and mr-IN recognition return Devanagari ("सुनीता") while households are often saved in
 * Roman letters ("Sunita Sharma"), so both are reduced to the same rough sound key. Several
 * matches, or an inexact one, are returned as a choice for the worker and never picked for them.
 */

import type { HouseholdProfile } from "./types";

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "ch", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", ळ: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h",
};
const VOWELS: Record<string, string> = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au",
};
const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

function devanagariToRoman(text: string): string {
  let out = "";
  const chars = Array.from(text.normalize("NFD"));
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      let next = chars[i + 1];
      if (next === "़") next = chars[++i + 1]; // nukta
      out += CONSONANTS[ch];
      if (MATRAS[next ?? ""]) {
        out += MATRAS[next];
        i++;
      } else if (next === "्") {
        i++; // virama: no vowel
      } else {
        out += "a";
      }
    } else if (VOWELS[ch]) out += VOWELS[ch];
    else if (ch === "ं" || ch === "ँ") out += "n";
    else out += ch;
  }
  return out;
}

const IGNORED = new Set(["ji", "didi", "smt", "shrimati", "tai", "mrs", "ms"]);

/** One key per word: spelling variants and inner a/e removed ("Verma" = "वर्मा"). */
function nameKeys(name: string): string[] {
  return devanagariToRoman(name.trim())
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w && !IGNORED.has(w))
    .map((w) => {
      const k = w
        .replace(/aa/g, "a")
        .replace(/ee|ii|y$/g, "i")
        .replace(/oo|uu/g, "u")
        .replace(/w/g, "v")
        .replace(/ph/g, "f")
        .replace(/chh?/g, "c")
        .replace(/([kgjtdbs])h/g, "$1")
        .replace(/z/g, "j")
        .replace(/(.)\1+/g, "$1");
      return k.slice(0, 1) + k.slice(1).replace(/[ae]/g, "");
    })
    .filter(Boolean);
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) || restA.slice(1) === restB || restA === restB.slice(1)
  );
}

/** Every word of `spoken` is found in `name` ("Sunita" fits "Sunita Sharma"). */
export function nameFits(spoken: string, name: string): boolean {
  const said = nameKeys(spoken);
  const saved = nameKeys(name);
  return said.length > 0 && said.every((k) => saved.includes(k));
}

/** Consonants only, across word breaks, with pairs the recogniser mixes up made the same. */
const soundOf = (text: string): string =>
  nameKeys(text).join("").replace(/[aeiouy]/g, "").replace(/d/g, "t").replace(/j/g, "s").replace(/(.)\1+/g, "$1");

export interface NameMatches {
  households: HouseholdProfile[];
  /** False when nothing matched properly and these only sound similar. */
  exact: boolean;
}

export function findHouseholdsByName(
  spoken: string,
  households: HouseholdProfile[]
): NameMatches {
  const fits = households.filter((h) => nameFits(spoken, h.name));
  if (fits.length > 0) return { households: fits, exact: true };
  const said = nameKeys(spoken);
  const similar = households.filter((h) => {
    const saved = nameKeys(h.name);
    return (
      said.length > 0 &&
      said.every((k) => saved.some((s) => k.length >= 3 && editDistanceAtMostOne(k, s)))
    );
  });
  if (similar.length > 0) return { households: similar, exact: false };
  // The English offline model splits names into words it knows: "soon either" for Sunita.
  const heard = soundOf(spoken);
  return {
    households: households.filter((h) => {
      const first = soundOf(h.name.trim().split(/\s+/)[0]);
      return first.length >= 3 && heard.includes(first);
    }),
    exact: false,
  };
}
