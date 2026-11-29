/**
 * reconcile.ts – Deterministic Live Register state machine.
 * Consumes AsrEvent { kind, text, t } and produces LiveState with provenance,
 * stability (tentative -> settled), cue-driven corrections, append-only history,
 * and explicit ambiguities.
 *
 * Same input timeline always produces identical output.
 */

import type {
  Ambiguity,
  AsrEvent,
  Correction,
  FieldEvent,
  FieldState,
  LiveField,
  LiveState,
  Mention,
} from "./types";
import { findMentions } from "../extract";
import { groundTemporal, type TemporalDirection } from "./grounder";

export const ALL_LIVE_FIELDS: LiveField[] = [
  "woman_name",
  "visit_date",
  "pregnancy_month",
  "weight_kg",
  "iron_given",
  "hemoglobin",
  "next_visit",
  "last_visit_date",
  "blood_pressure",
];

const NUMERIC_FIELDS: ReadonlySet<LiveField> = new Set<LiveField>([
  "weight_kg",
  "pregnancy_month",
  "hemoglobin",
]);

const TEMPORAL_FIELDS: ReadonlySet<LiveField> = new Set<LiveField>([
  "next_visit",
  "last_visit_date",
  "visit_date",
]);

const CUE_PHRASES = [
  "mera matlab",
  "i mean",
  "actually",
  "matlab",
  "nahin",
  "nahi",
  "sorry",
  "galat",
  "ruko",
  "wait",
  "nai",
  "नहीं",
  "मतलब",
  "गलत",
  "रुको",
  "सॉरी",
];

const VERB_MARKERS = new Set([
  "diya",
  "di",
  "diye",
  "hai",
  "hain",
  "hua",
  "hui",
  "kiya",
  "ki",
  "दिया",
  "दी",
  "दिए",
  "है",
  "हैं",
  "हुआ",
  "हुई",
  "किया",
]);

type TokenSpan = { text: string; lower: string; start: number; end: number; idx: number };

function tokenizeWithSpans(text: string): TokenSpan[] {
  const tokens: TokenSpan[] = [];
  const re = /[^\s,।.!?]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    tokens.push({
      text: m[0],
      lower: m[0].toLowerCase(),
      start: m.index,
      end: m.index + m[0].length,
      idx: tokens.length,
    });
  }
  return tokens;
}

function tokenIndexAtOrAfter(tokens: TokenSpan[], charOffset: number): number {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].start >= charOffset || tokens[i].end > charOffset) return i;
  }
  return tokens.length;
}

function emptyFieldState(): FieldState {
  return {
    value: null,
    status: "missing",
    span: null,
    phrase: null,
    locked: false,
    firstSeq: 0,
    firstT: 0,
  };
}

export function createInitialLiveState(refDate = "2026-11-28"): LiveState {
  const fields = {} as Record<LiveField, FieldState>;
  for (const f of ALL_LIVE_FIELDS) {
    fields[f] = emptyFieldState();
  }
  fields.visit_date = {
    value: refDate,
    status: "derived",
    span: null,
    phrase: null,
    locked: false,
    firstSeq: 0,
    firstT: 0,
  };
  return {
    finalText: "",
    interimText: "",
    seq: 0,
    fields,
    corrections: [],
    history: [],
    ambiguities: [],
  };
}

type CueHit = {
  cue: string;
  start: number;
  end: number;
  startTokenIdx: number;
  endTokenIdx: number;
};

function findCorrectionCues(text: string, tokens: TokenSpan[]): CueHit[] {
  const lower = text.toLowerCase();
  const hits: CueHit[] = [];

  for (const cue of CUE_PHRASES) {
    let idx = 0;
    while ((idx = lower.indexOf(cue, idx)) !== -1) {
      const beforeOk = idx === 0 || /[\s,।.!?]/.test(lower[idx - 1]);
      const afterIdx = idx + cue.length;
      const afterOk = afterIdx === lower.length || /[\s,।.!?]/.test(lower[afterIdx]);
      if (beforeOk && afterOk) {
        const startTokenIdx = tokenIndexAtOrAfter(tokens, idx);
        const endTokenIdx = tokenIndexAtOrAfter(tokens, afterIdx);
        // Negation guard: if followed within 2 tokens by a giving/verb marker, it's negation
        const next1 = tokens[endTokenIdx]?.lower;
        const next2 = tokens[endTokenIdx + 1]?.lower;
        const isNegation =
          (next1 !== undefined && VERB_MARKERS.has(next1)) ||
          (next2 !== undefined && VERB_MARKERS.has(next2));

        if (!isNegation) {
          hits.push({
            cue: text.slice(idx, afterIdx),
            start: idx,
            end: afterIdx,
            startTokenIdx,
            endTokenIdx,
          });
        }
      }
      idx += cue.length;
    }
  }

  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  // Dedupe overlapping cues (e.g. "mera matlab" vs "matlab")
  const clean: CueHit[] = [];
  for (const h of hits) {
    const prev = clean[clean.length - 1];
    if (prev && h.start < prev.end) continue;
    clean.push(h);
  }
  return clean;
}

type ResolvedMention = {
  field: LiveField;
  value: string | number | boolean;
  start: number;
  end: number;
  phrase: string;
  tokenStart: number;
  tokenEnd: number;
  fromBare?: boolean;
};

/**
 * Pure reconciliation function: consumes an AsrEvent and returns the next LiveState.
 */
export function reconcile(
  state: LiveState,
  event: AsrEvent,
  refDate = "2026-11-28"
): LiveState {
  const trimmedEventText = event.text.trim();

  // Dedupe exact consecutive final event
  if (event.kind === "final" && trimmedEventText) {
    const lastPart = state.finalText.trim().split(/\s+/).slice(-trimmedEventText.split(/\s+/).length).join(" ");
    if (state.finalText && lastPart === trimmedEventText) {
      return state;
    }
  }

  const nextFinalText =
    event.kind === "final"
      ? [state.finalText, trimmedEventText].filter(Boolean).join(" ")
      : state.finalText;
  const nextInterimText =
    event.kind === "final" ? "" : trimmedEventText;

  const seq = state.seq + 1;
  const T = [nextFinalText, nextInterimText].filter(Boolean).join(" ");

  if (!T) {
    return {
      ...state,
      finalText: nextFinalText,
      interimText: nextInterimText,
      seq,
    };
  }

  const tokens = tokenizeWithSpans(T);
  const rawMentions = findMentions(T, "hi");
  const cues = findCorrectionCues(T, tokens);

  const ambiguities: Ambiguity[] = [];
  const resolved: ResolvedMention[] = [];

  // Step 1: Resolve typed mentions & ground unambiguous temporal mentions
  for (const m of rawMentions) {
    const tokenStart = tokenIndexAtOrAfter(tokens, m.start);
    const tokenEnd = tokenIndexAtOrAfter(tokens, m.end);

    if (m.kind === "typed" && m.field) {
      resolved.push({
        field: m.field,
        value: m.value,
        start: m.start,
        end: m.end,
        phrase: m.phrase,
        tokenStart,
        tokenEnd,
      });
    } else if (m.kind === "bare_temporal") {
      // Check context window around temporal phrase (6 tokens before & after)
      const ctxTokens = tokens.slice(
        Math.max(0, tokenStart - 6),
        Math.min(tokens.length, tokenEnd + 6)
      );
      const ctxStr = ctxTokens.map((tk) => tk.text).join(" ");

      // Explicit field keyword nearby?
      let forcedDir: TemporalDirection | null = null;
      if (/\b(?:next\s+visit|agli\s+visit|agali\s+visit)\b/i.test(ctxStr)) {
        forcedDir = "future";
      } else if (/\b(?:last\s+visit|pichhli\s+visit|pichli\s+visit)\b/i.test(ctxStr)) {
        forcedDir = "past";
      }

      const gr = groundTemporal(String(m.value), refDate, forcedDir, ctxStr);
      if (gr.kind === "resolved") {
        const targetField: LiveField =
          gr.direction === "present"
            ? "visit_date"
            : gr.direction === "past"
            ? "last_visit_date"
            : "next_visit";
        resolved.push({
          field: targetField,
          value: gr.date,
          start: m.start,
          end: m.end,
          phrase: m.phrase,
          tokenStart,
          tokenEnd,
        });
      } else if (gr.kind === "ambiguity") {
        // Defer if a correction cue precedes it (A2 bare temporal binding)
        const precedingCue = [...cues]
          .reverse()
          .find(
            (c) =>
              c.end <= m.start && tokenStart - c.endTokenIdx <= 3
          );
        if (!precedingCue) {
          ambiguities.push(gr.ambiguity);
        } else {
          // Will be bound in Step 2 via cue!
          resolved.push({
            field: "next_visit", // placeholder overridden by cue binding
            value: String(m.value),
            start: m.start,
            end: m.end,
            phrase: m.phrase,
            tokenStart,
            tokenEnd,
            fromBare: true,
          });
        }
      }
    } else if (m.kind === "bare_number") {
      resolved.push({
        field: "weight_kg", // placeholder; only kept if bound by a cue
        value: m.value,
        start: m.start,
        end: m.end,
        phrase: m.phrase,
        tokenStart,
        tokenEnd,
        fromBare: true,
      });
    }
  }

  // Step 2: Apply A2 correction cue binding
  const supersededIndices = new Set<number>();
  const newCorrections: Correction[] = [...state.corrections];
  const seenCueKeys = new Set<string>(
    state.corrections.map((c) => `${c.field}|${String(c.from)}|${String(c.to)}|${c.cueSpan[0]}`)
  );

  const boundValues = new Map<LiveField, ResolvedMention>();
  const conflictFields = new Map<LiveField, ResolvedMention[]>();

  // Walk mentions and cues
  for (let i = 0; i < resolved.length; i++) {
    const curr = resolved[i];
    const cue = [...cues]
      .reverse()
      .find(
        (c) => c.end <= curr.start && curr.tokenStart - c.endTokenIdx <= 3
      );

    if (cue) {
      if (curr.fromBare && typeof curr.value === "number") {
        // Bare number: find nearest previous numeric mention within 12 tokens
        const candidates: ResolvedMention[] = [];
        for (let j = i - 1; j >= 0; j--) {
          const prev = resolved[j];
          if (prev.fromBare) continue;
          if (!NUMERIC_FIELDS.has(prev.field)) continue;
          if (cue.startTokenIdx - prev.tokenEnd <= 12) {
            candidates.push(prev);
          }
        }
        if (candidates.length >= 2) {
          // Check if two numeric mentions of different fields lie within 3 tokens of each other
          const first = candidates[0];
          const second = candidates.find(
            (c) =>
              c.field !== first.field &&
              Math.abs(first.tokenStart - c.tokenStart) <= 3
          );
          if (second) {
            ambiguities.push({
              question: `"${curr.phrase}" kis ke liye hai: ${first.field} (${first.value}) ya ${second.field} (${second.value})?`,
              options: [
                { label: `${first.field}: ${curr.value}`, field: first.field, value: curr.value },
                { label: `${second.field}: ${curr.value}`, field: second.field, value: curr.value },
              ],
            });
            supersededIndices.add(i);
            continue;
          }
        }
        if (candidates.length >= 1) {
          const target = candidates[0];
          curr.field = target.field;
          curr.fromBare = false;
          const prevIdx = resolved.indexOf(target);
          if (prevIdx !== -1) supersededIndices.add(prevIdx);

          const key = `${target.field}|${String(target.value)}|${String(curr.value)}|${cue.start}`;
          if (!seenCueKeys.has(key)) {
            seenCueKeys.add(key);
            newCorrections.push({
              field: target.field,
              from: target.value,
              to: curr.value,
              cue: cue.cue,
              cueSpan: [cue.start, cue.end],
              seq,
            });
          }
        }
      } else if (curr.fromBare && typeof curr.value === "string") {
        // Bare temporal: bind to nearest previous temporal mention within 12 tokens
        let target: ResolvedMention | undefined;
        for (let j = i - 1; j >= 0; j--) {
          const prev = resolved[j];
          if (prev.fromBare) continue;
          if (TEMPORAL_FIELDS.has(prev.field) && cue.startTokenIdx - prev.tokenEnd <= 12) {
            target = prev;
            break;
          }
        }
        if (target) {
          const dir: TemporalDirection =
            target.field === "last_visit_date" ? "past" : "future";
          const gr = groundTemporal(curr.value, refDate, dir);
          if (gr.kind === "resolved") {
            curr.field = target.field;
            curr.value = gr.date;
            curr.fromBare = false;
            const prevIdx = resolved.indexOf(target);
            if (prevIdx !== -1) supersededIndices.add(prevIdx);

            const key = `${target.field}|${String(target.value)}|${gr.date}|${cue.start}`;
            if (!seenCueKeys.has(key)) {
              seenCueKeys.add(key);
              newCorrections.push({
                field: target.field,
                from: target.value,
                to: gr.date,
                cue: cue.cue,
                cueSpan: [cue.start, cue.end],
                seq,
              });
            }
          }
        }
      } else if (!curr.fromBare) {
        // Typed replacement: supersede nearest previous mention of same field
        for (let j = i - 1; j >= 0; j--) {
          const prev = resolved[j];
          if (!prev.fromBare && prev.field === curr.field) {
            supersededIndices.add(j);
            if (prev.value !== curr.value) {
              const key = `${curr.field}|${String(prev.value)}|${String(curr.value)}|${cue.start}`;
              if (!seenCueKeys.has(key)) {
                seenCueKeys.add(key);
                newCorrections.push({
                  field: curr.field,
                  from: prev.value,
                  to: curr.value,
                  cue: cue.cue,
                  cueSpan: [cue.start, cue.end],
                  seq,
                });
              }
            }
            break;
          }
        }
      }
    }
  }

  // Collect active (non-superseded, non-bare) mentions per field
  for (let i = 0; i < resolved.length; i++) {
    if (supersededIndices.has(i)) continue;
    const m = resolved[i];
    if (m.fromBare) continue;

    const existing = boundValues.get(m.field);
    if (!existing) {
      boundValues.set(m.field, m);
    } else if (existing.value !== m.value) {
      // Two mentions of same field with NO cue -> needs_check + Ambiguity
      const list = conflictFields.get(m.field) ?? [existing];
      list.push(m);
      conflictFields.set(m.field, list);
    }
  }

  for (const [field, list] of Array.from(conflictFields.entries())) {
    const first = list[0];
    const last = list[list.length - 1];
    ambiguities.push({
      question: `${field} ke liye do baatein aayin: ${String(first.value)} ya ${String(last.value)}?`,
      options: [
        { label: `${String(first.value)}`, field, value: first.value },
        { label: `${String(last.value)}`, field, value: last.value },
      ],
    });
  }

  // Step 3: Produce next FieldStates + append-only history
  const nextFields = { ...state.fields };
  const nextHistory: FieldEvent[] = [...state.history];
  const correctedFieldSet = new Set<LiveField>(
    newCorrections.map((c) => c.field)
  );

  for (const field of ALL_LIVE_FIELDS) {
    const prev = state.fields[field];
    const candidate = boundValues.get(field);
    const hasConflict = conflictFields.has(field);

    // Locked field protection: never overwrite by speech unless a cue specifically corrected it
    if (prev.locked) {
      const cueTargetedLocked = newCorrections.some(
        (c) => c.field === field && c.seq === seq
      );
      if (!cueTargetedLocked) {
        continue;
      }
    }

    if (!candidate) {
      if (field === "visit_date" && prev.value !== null) {
        continue;
      }
      continue;
    }

    // Check typo thresholds
    const isTypo =
      (field === "weight_kg" &&
        typeof candidate.value === "number" &&
        (candidate.value < 25 || candidate.value > 150)) ||
      (field === "pregnancy_month" &&
        typeof candidate.value === "number" &&
        (candidate.value < 1 || candidate.value > 9));

    const sameValueAndSpan =
      prev.value === candidate.value &&
      prev.span !== null &&
      prev.span[0] === candidate.start;

    const firstSeq = sameValueAndSpan ? prev.firstSeq : seq;
    const firstT = sameValueAndSpan ? prev.firstT : event.t;

    const isSettled =
      event.kind === "final" ||
      (sameValueAndSpan && seq - prev.firstSeq >= 1) ||
      (sameValueAndSpan && event.t - prev.firstT >= 700);

    let nextStatus: FieldState["status"];
    if (hasConflict || isTypo) {
      nextStatus = "needs_check";
    } else if (correctedFieldSet.has(field)) {
      nextStatus = "corrected";
    } else if (isSettled) {
      nextStatus = "settled";
    } else {
      nextStatus = "tentative";
    }

    // History tracking
    if (prev.value === null || prev.status === "missing") {
      nextHistory.push({
        seq,
        t: event.t,
        field,
        kind: "set",
        from: null,
        to: candidate.value,
        phrase: candidate.phrase,
      });
    } else if (prev.value !== candidate.value) {
      const hasNewCue = newCorrections.some(
        (c) => c.field === field && c.seq === seq
      );
      if (hasNewCue) {
        nextHistory.push({
          seq,
          t: event.t,
          field,
          kind: "correct",
          from: prev.value,
          to: candidate.value,
          phrase: candidate.phrase,
        });
      } else if (prev.status !== "tentative") {
        nextHistory.push({
          seq,
          t: event.t,
          field,
          kind: "revise",
          from: prev.value,
          to: candidate.value,
          phrase: candidate.phrase,
        });
      }
    }

    nextFields[field] = {
      value: candidate.value,
      status: nextStatus,
      span: [candidate.start, candidate.end],
      phrase: candidate.phrase,
      locked: prev.locked,
      firstSeq,
      firstT,
    };
  }

  return {
    finalText: nextFinalText,
    interimText: nextInterimText,
    seq,
    fields: nextFields,
    corrections: newCorrections,
    history: nextHistory,
    ambiguities,
  };
}

/** Manually lock a field so later speech cannot silently overwrite it. */
export function lockField(
  state: LiveState,
  field: LiveField,
  value: string | number | boolean | null,
  t = 0
): LiveState {
  const prev = state.fields[field];
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    fields: {
      ...state.fields,
      [field]: {
        ...prev,
        value,
        status: value === null ? "missing" : "settled",
        locked: true,
        firstSeq: prev.firstSeq || seq,
        firstT: prev.firstT || t,
      },
    },
    history: [
      ...state.history,
      {
        seq,
        t,
        field,
        kind: "lock",
        from: prev.value,
        to: value,
        phrase: prev.phrase,
      },
    ],
  };
}

/** Resolve an ambiguity by picking one of the user's chosen options. */
export function resolveAmbiguity(
  state: LiveState,
  field: LiveField,
  value: unknown,
  t = 0
): LiveState {
  const locked = lockField(
    state,
    field,
    value as string | number | boolean | null,
    t
  );
  return {
    ...locked,
    ambiguities: state.ambiguities.filter(
      (a) => !a.options.some((o) => o.field === field)
    ),
  };
}
