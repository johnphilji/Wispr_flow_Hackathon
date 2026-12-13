/**
 * VoiceGuide – one conversation that stays open while the screens change behind it.
 * It speaks, then listens, then acts. The microphone is never open while it speaks, everything it
 * says is also written, and every answer can be tapped or typed instead.
 */

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AudioLines, HelpCircle, Mic, Pause, RotateCcw, Send, Square, X } from "lucide-react";
import { Chip } from "@/components/ui";
import { transact } from "@/lib/db/localStore";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { dueReason } from "@/lib/dueLabels";
import { currentWorklist } from "@/lib/worklist";
import { aiAllowed, aiCopy, aiReady, askOnline, setAiAllowed } from "@/lib/ai/ask";
import { findTerms, meaning } from "@/lib/glossary";
import { detectIntent } from "@/lib/spokenIntent";
import { tourCopy } from "@/lib/tourCopy";
import { getWorker } from "@/lib/worker";
import { safetyCopy, spokenReasons } from "@/lib/clinical/copy";
import { setVillageMode } from "@/lib/villageMode";
import { getPendingFollowUps, listFollowUps } from "@/lib/followups";
import { BRIEFING, connectGuide, currentActions, openGuide } from "@/lib/guide/bus";
import { buildBriefing } from "@/lib/briefing";
import { membersToCheck } from "@/lib/idScans";
import { getOpenReferrals } from "@/lib/referrals";
import { handsFree, setHandsFree, watchForSpeech } from "@/lib/voice/bargeIn";
import { setTones, tone, tonesOn } from "@/lib/voice/tones";
import { handsFreeCopy } from "@/lib/tourCopy";
import { afterCreated, isEcho, respond, type GuideContext, type GuideReply, type Pending } from "@/lib/guide/guide";
import type { GuidePhase } from "@/lib/guide/guideCopy";
import { createHousehold, getHousehold, getPreviousConfirmedVisit, listHouseholds } from "@/lib/households";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speak";
import { listRecords } from "@/lib/storage";
import type { FieldKey, HouseholdProfile } from "@/lib/types";
import { useVoiceSession } from "@/lib/useVoiceSession";
import { loadVisitSession } from "@/lib/visitSession";
import { getForm, pick } from "@/lib/forms/schemas";

/** Lets the loudspeaker fall silent before the microphone opens. */
const MIC_DELAY_MS = 300;
/**
 * Without internet Next.js changes pages with a full reload. The conversation waits here for the
 * next page (this tab only, read once, ignored when old).
 */
const RESUME_KEY = "asha.guide.resume";
const RESUME_MAX_AGE_MS = 20_000;
interface Resume {
  at: number;
  reply: GuideReply;
  focus: string | null;
}

/** `quiet`: on pages with their own microphone, so there is still only one voice button. */
export function VoiceGuideButton({ quiet = false }: { quiet?: boolean }) {
  const [lang] = useAppLang();
  const g = getTranslations(lang).guide;
  return (
    <button
      type="button"
      onClick={() => openGuide()}
      aria-label={g.open}
      title={g.open}
      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${quiet ? "border border-line bg-surface text-ink" : "bg-[var(--accent)] text-[var(--accent-ink)]"}`}
    >
      {quiet ? <HelpCircle size={19} aria-hidden="true" /> : <AudioLines size={19} aria-hidden="true" />}
    </button>
  );
}

function describePrevious(h: HouseholdProfile, t: Translations): string | null {
  const visit = getPreviousConfirmedVisit(h.id);
  if (!visit) return null;
  const v = visit.values ?? {};
  const parts: string[] = [];
  const add = (key: FieldKey, value: string | undefined) => value && parts.push(`${t.fields[key]} ${value}`);
  add("pregnancy_month", v.pregnancy_month?.toString());
  add("weight_kg", v.weight_kg === undefined ? undefined : `${v.weight_kg} kg`);
  add("iron_given", v.iron_given === undefined ? undefined : v.iron_given ? t.values.yes : t.values.no);
  add("hemoglobin", v.hemoglobin === "not_recorded" ? t.values.notChecked : v.hemoglobin?.toString());
  add("blood_pressure", v.blood_pressure);
  const open = getPendingFollowUps(h.id).map((f) => f.title);
  return [
    t.guide.previous(h.name, formatDisplayDate(v.visit_date ?? visit.visit_date ?? visit.created_at.slice(0, 10))),
    parts.length > 0 ? `${parts.join(", ")}.` : "", // one sentence, not a list of fragments
    open.length > 0 ? t.guide.previousOpen(open.slice(0, 3)) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function VoiceGuide() {
  const router = useRouter();
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const g = t.guide;

  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<GuidePhase>("idle");
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState<GuideReply | null>(null);
  const [typed, setTyped] = useState("");
  const pendingRef = useRef<Pending | null>(null);
  const lastSaidRef = useRef("");
  const focusRef = useRef<string | null>(null);
  const aiAskRef = useRef<string | null>(null); // the question waiting for "yes, ask online"
  const turnRef = useRef(0); // a newer turn makes every older callback harmless
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const stopWatchRef = useRef<() => void>(() => {}); // hands-free: listening for her voice while speaking
  const silentRef = useRef(0);
  const [free, setFree] = useState(false);
  const [sounds, setSounds] = useState(true);

  const voice = useVoiceSession({
    lang,
    mode: "single",
    onEvent: (ev) => {
      setHeard(ev.text);
      if (ev.kind !== "final") return;
      silentRef.current = 0;
      if (isEcho(ev.text, lastSaidRef.current)) {
        listen();
        return;
      }
      void handle(ev.text);
    },
  });
  const { start, abort, status, error } = voice;

  const newTurn = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    stopWatchRef.current();
    abort();
    stopSpeaking();
    return ++turnRef.current;
  }, [abort]);

  function listen() {
    const p = pendingRef.current;
    setHeard("");
    setPhase(p === null ? "listening" : p.kind === "choose" ? "clarification_required" : p.kind.startsWith("confirm") ? "confirming" : "listening");
    tone("listen");
    start();
  }

  /** Say it, then run `after` (by default: listen). Works the same with no voice installed. */
  function say(text: string, as: GuidePhase, after: () => void = listen) {
    const turn = newTurn();
    if (text) lastSaidRef.current = text;
    let finished = false;
    const done = () => {
      if (finished || turn !== turnRef.current) return;
      finished = true;
      stopWatchRef.current();
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => turn === turnRef.current && after(), MIC_DELAY_MS);
    };
    if (!text) return done();
    setPhase(as);
    // Some browsers never report the end of speech.
    timerRef.current = setTimeout(done, 9000 + text.length * 150);
    speak(text, lang, done);
    if (!handsFree()) return;
    // speak() has just released the microphone; now only the loudness is measured.
    stopWatchRef.current = watchForSpeech(() => {
      if (turn !== turnRef.current || finished) return;
      newTurn();
      after();
    });
  }

  function context(): GuideContext {
    const actions = currentActions();
    const households = listHouseholds();
    const focusId = actions.householdId ?? focusRef.current;
    const draft = loadVisitSession();
    const safety = safetyCopy(lang);
    return {
      copy: g,
      households,
      items: currentWorklist(),
      focus: focusId ? getHousehold(focusId) : null,
      lastSaid: lastSaidRef.current,
      describePrevious: (h) => describePrevious(h, t),
      formName: (id) => pick(getForm(id)!.label, lang),
      itemLine: (i) =>
        i.priority
          ? `${i.household_name}: ${spokenReasons(i.priority.hits, lang)}. ${i.priority.referred ? safety.notSeen : safety.notReferred}.`
          : `${i.household_name}: ${dueReason(i, t)}.`,
      meaningOf: (text) => {
        const r = findTerms(text);
        return r.exact ? `${r.hits[0].term}: ${meaning(r.hits[0], lang)}` : null;
      },
      safety,
      referSummary: actions.refer?.summary ?? null,
      draft: draft && {
        householdId: draft.householdId,
        name: draft.householdId ? getHousehold(draft.householdId)?.name ?? null : null,
      },
      onVisitPage: pathname.startsWith("/visit"),
      canSave: Boolean(actions.save),
      saveBlocked: actions.saveBlocked
        ? { text: actions.saveBlocked.text, canConfirm: Boolean(actions.saveBlocked.confirm) }
        : null,
      canNext: Boolean(actions.next),
      canCorrect: Boolean(actions.correct),
      canRepeat: Boolean(actions.repeat),
    };
  }

  function keepForNextPage(r: GuideReply) {
    try {
      const resume: Resume = { at: Date.now(), reply: r, focus: focusRef.current };
      sessionStorage.setItem(RESUME_KEY, JSON.stringify(resume));
    } catch {
      // Without it the guide is simply closed after an offline page change
    }
  }

  function go(href: string, r: GuideReply) {
    keepForNextPage(r);
    router.push(href);
  }

  function show(r: GuideReply) {
    pendingRef.current = r.pending;
    if (r.pending && "household" in r.pending) focusRef.current = r.pending.household.id;
    setReply(r);
  }

  /** Nothing here knows the answer: ask online if she allowed it, offer it if not. */
  async function tryOnline(question: string, r: GuideReply, agreed: boolean) {
    const a = aiCopy(lang);
    const turn = turnRef.current;
    if (!agreed && !(await aiReady())) return turn === turnRef.current ? say(r.say, "speaking") : undefined;
    if (turn !== turnRef.current) return;
    if (!agreed && !aiAllowed()) {
      aiAskRef.current = question;
      show({ say: a.offer, pending: null, options: [g.yes, g.no] });
      say(a.offer, "speaking");
      return;
    }
    show({ say: a.wait, pending: null, options: [] });
    const answer = await askOnline(question, lang, listHouseholds().map((h) => h.name));
    if (turn !== turnRef.current) return;
    show(answer ? { say: answer.reply, pending: null, ai: true } : { say: a.failed, pending: null });
    say(answer?.spoken ?? a.failed, "speaking");
  }

  async function handle(text: string) {
    newTurn();
    setHeard(text);
    setPhase("processing");
    const question = aiAskRef.current;
    aiAskRef.current = null;
    const answered = question ? detectIntent(text) : null;
    if (question && answered === "yes") {
      setAiAllowed(true);
      void tryOnline(question, { say: "", pending: null }, true);
      return;
    }
    if (question && answered === "no") {
      show({ say: g.cancelled, pending: null });
      say(g.cancelled, "speaking");
      return;
    }
    const r = respond(text, pendingRef.current, context());
    show(r);
    if (r.unknown) {
      void tryOnline(text, r, false);
      return;
    }
    const actions = currentActions();
    const e = r.effect;

    switch (e?.kind) {
      case "navigate":
        go(e.href, r);
        break;
      case "dictate":
        focusRef.current = e.householdId;
        say(r.say, "speaking", () => {
          close();
          if (actions.dictate && actions.householdId === e.householdId) actions.dictate();
          else router.push(`/visit?householdId=${encodeURIComponent(e.householdId)}&listen=1`);
        });
        return;
      case "form": {
        if (e.householdId) focusRef.current = e.householdId;
        const query = new URLSearchParams({ form: e.form, listen: "1" });
        if (e.householdId) query.set("householdId", e.householdId);
        say(r.say, "speaking", () => {
          close();
          router.push(`/record?${query}`);
        });
        return;
      }
      case "back":
        keepForNextPage(r);
        router.back();
        break;
      case "create_household": {
        setPhase("executing");
        try {
          const created = await transact(() => createHousehold(e.name, e.village || undefined));
          const next = afterCreated(created, g);
          show(next);
          if (next.effect?.kind === "navigate") go(next.effect.href, next);
          say(next.say, "speaking");
        } catch {
          show({ say: t.off.store.writeFailed, pending: null });
          say(t.off.store.writeFailed, "speaking");
        }
        return;
      }
      case "save": {
        setPhase("executing");
        const saved = (await actions.save?.()) ?? false;
        if (saved) tone("done");
        const next = saved ? currentWorklist().find((i) => i.household_id !== focusRef.current && (i.priority || i.bucket === "overdue" || i.bucket === "today")) : null;
        const line = !saved ? g.notSaved : next ? `${t.off.sync.savedHere} ${handsFreeCopy(lang).next(next.household_name)}` : t.off.sync.savedHere;
        show({ say: line, pending: null });
        if (saved && pathname.startsWith("/visit")) keepForNextPage({ say: line, pending: null }); // the record page opens next
        say(line, "speaking", saved ? close : listen);
        return;
      }
      case "refer": {
        setPhase("executing");
        const made = (await actions.refer?.create()) ?? false;
        const line = made ? safetyCopy(lang).made : safetyCopy(lang).failed;
        show({ say: line, pending: null });
        say(line, "speaking", made ? close : listen); // the slip is on screen now
        return;
      }
      case "offline":
        if (!setVillageMode(e.on)) {
          show({ say: t.off.store.writeFailed, pending: null });
          say(t.off.store.writeFailed, "speaking");
          return;
        }
        break;
      case "confirm_date":
        actions.saveBlocked?.confirm?.();
        // The screen updates first; then ask about saving (or the next open point).
        timerRef.current = setTimeout(() => void handle("save karo"), 100);
        return;
      case "correct": {
        const line = actions.correct?.(e.text) ?? g.changeNowhere;
        show({ say: line, pending: null });
        say(line, "speaking");
        return;
      }
      case "next":
        // The screen's own questions take over from here.
        say(r.say, "speaking", () => {
          close();
          actions.next?.();
        });
        return;
      case "repeat_page":
        close();
        actions.repeat?.();
        return;
      case "discard":
        actions.discard?.();
        break;
      case "pause":
        pause(true);
        return;
      case "manual":
        newTurn();
        setPhase("paused");
        inputRef.current?.focus();
        return;
    }
    say(r.say, "speaking");
  }

  function pause(announce = false) {
    newTurn();
    setPhase("paused");
    if (announce) setReply({ say: g.paused, pending: pendingRef.current });
  }

  function close() {
    newTurn();
    pendingRef.current = null;
    aiAskRef.current = null;
    lastSaidRef.current = "";
    setPhase("idle");
    setOpen(false);
  }

  // Opened by the button or handed a command by a screen.
  const onOpen = useRef<(command: string | null) => void>(() => {});
  onOpen.current = (command) => {
    setOpen(true);
    setTyped("");
    setFree(handsFree());
    setSounds(tonesOn());
    silentRef.current = 0;
    if (command && command !== BRIEFING) {
      void handle(command);
      return;
    }
    pendingRef.current = null;
    setHeard("");
    const name = getWorker().name.trim().split(/\s+/)[0];
    const hello = name ? g.greeting.replace(/^[^!]+!/, tourCopy(lang).hello(name)) : g.greeting;
    const brief =
      command === BRIEFING
        ? buildBriefing({
            hello: tourCopy(lang).hello(name ?? ""),
            items: currentWorklist(),
            openReferrals: getOpenReferrals().length,
            namesToCheck: membersToCheck().length,
            online: navigator.onLine,
            lang,
            reason: (i) => (i.priority ? spokenReasons(i.priority.hits, lang) : dueReason(i, t)),
          })
        : null;
    setReply({ say: brief?.say ?? hello, pending: null, options: brief?.options.length ? brief.options : undefined });
    say(brief?.say ?? hello, "greeting");
    setTimeout(() => panelRef.current?.focus(), 0);
  };
  useEffect(() => connectGuide((command) => onOpen.current(command)), []);

  const resumeRef = useRef<(r: Resume) => void>(() => {});
  resumeRef.current = ({ reply: r, focus }) => {
    if (open) return; // an ordinary page change: the conversation is still running
    focusRef.current = focus;
    setOpen(true);
    show(r);
    say(r.say, "speaking");
  };
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RESUME_KEY);
      sessionStorage.removeItem(RESUME_KEY);
      const resume = raw ? (JSON.parse(raw) as Resume) : null;
      if (resume && Date.now() - resume.at < RESUME_MAX_AGE_MS) resumeRef.current(resume);
    } catch {
      // Nothing to continue
    }
  }, [pathname]);

  // The recogniser closed without an answer: wait for the worker instead of reopening for ever.
  useEffect(() => {
    if (!open) return;
    if (status === "error") setPhase("error");
    else if (status === "idle" && error === "no_speech") {
      // Hands-free tries again a few times, then rests.
      if (handsFree() && ++silentRef.current < 3) {
        listen();
        return;
      }
      setPhase("paused");
      setReply((r) => ({ say: g.nothingHeard, pending: r?.pending ?? null, options: r?.options }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, error, open]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopWatchRef.current();
      stopSpeaking();
    },
    []
  );

  if (!open) return null;

  const micOpen = voice.active;
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label={g.title}
      data-phase={phase}
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="voice-guide no-print"
    >
      <div className="flex items-center gap-2 min-w-0">
        <AudioLines size={18} className="shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
        <p className="font-bold text-[15px] text-ink min-w-0 flex-1" role="status">
          {g.phase[phase]}
        </p>
        <span className="text-[12px] text-ink-soft text-right">{t.off.voice.mode[voice.voiceMode]}</span>
        <button type="button" onClick={close} aria-label={g.close} className="btn-ghost min-w-[44px] min-h-[44px] p-2">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-2 max-h-[38vh] overflow-y-auto" aria-live="polite">
        {reply?.say && <p className="text-[16px] leading-snug font-semibold text-ink break-words">{reply.say}</p>}
        {reply?.ai && (
          <p className="text-[13px] text-ink-soft">
            {aiCopy(lang).tag}{" "}
            <button type="button" className="underline min-h-[32px]" onClick={() => { setAiAllowed(false); pause(); }}>{aiCopy(lang).off}</button>
          </p>
        )}
        {heard && (
          <p className="text-[14px] text-ink-soft break-words">
            {g.heard}: &ldquo;{heard}&rdquo;
          </p>
        )}
        {phase === "error" && error && <p className="text-[14px] text-[var(--red-dk)]">{t.finale.voice.err[error]}</p>}
        <div className="flex flex-wrap gap-2">
          {(reply?.options ?? (pendingRef.current ? [] : g.examples)).map((o) => (
            <Chip key={o} onClick={() => void handle(o)}>
              {o}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {voice.supported && (
          <button
            type="button"
            onClick={() => (micOpen ? pause() : (newTurn(), listen()))}
            aria-pressed={micOpen}
            className={`${micOpen ? "btn-secondary" : "btn-accent"} gap-2 !min-h-[48px]`}
          >
            {micOpen ? <Square size={16} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
            {micOpen ? g.stopListening : g.resume}
          </button>
        )}
        {(phase === "speaking" || phase === "greeting") && (
          <button type="button" onClick={() => pause()} className="btn-secondary gap-2 !min-h-[48px]">
            <Pause size={16} aria-hidden="true" />
            {g.pause}
          </button>
        )}
        <button
          type="button"
          onClick={() => void handle("dobara bolo")}
          className="btn-ghost gap-2 !min-h-[48px]"
        >
          <RotateCcw size={16} aria-hidden="true" />
          {g.repeat}
        </button>
      </div>

      <div className="flex flex-wrap gap-x-5">
        {(
          [
            [handsFreeCopy(lang).free, free, (on: boolean) => { setHandsFree(on); setFree(on); if (!on) stopWatchRef.current(); }],
            [handsFreeCopy(lang).sounds, sounds, (on: boolean) => { setTones(on); setSounds(on); }],
          ] as const
        ).map(([label, on, set]) => (
          <label key={label} className="flex items-center gap-2 min-h-[44px] text-[14px] text-ink">
            <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="w-5 h-5" />
            {label}
          </label>
        ))}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const text = typed.trim();
          if (!text) return;
          setTyped("");
          void handle(text);
        }}
      >
        <input
          ref={inputRef}
          value={typed}
          onFocus={() => (micOpen || phase === "speaking" || phase === "greeting") && pause()}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={g.typeHere}
          aria-label={g.typeHere}
          className="input-field flex-1 min-w-0"
        />
        <button type="submit" disabled={!typed.trim()} aria-label={g.send} className="btn-primary !px-4 shrink-0">
          <Send size={17} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
