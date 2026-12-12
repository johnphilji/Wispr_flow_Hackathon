/**
 * /record – One voice screen for every form in `src/lib/forms/schemas.ts`. The worker talks, the
 * fields fill in, the app asks for what is left, and nothing is stored before it is confirmed.
 * Without `?form=` it offers the kinds of visit. Pregnancy opens the Live Register (`/visit`).
 */

"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SafetyAlert } from "@/components/SafetyAlert";
import { screenForm } from "@/lib/clinical/referralRules";
import { formReadings } from "@/lib/clinical/slip";
import { useRouter, useSearchParams } from "next/navigation";
import { Baby, Check, CheckCircle2, HeartPulse, MessageCircleQuestion, Mic, Pencil, Square, Syringe, Thermometer, Users } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { InputModeTag } from "@/components/InputModeTag";
import { SyncStatusLine } from "@/components/SyncStatus";
import { VoiceAnswerBar } from "@/components/VoiceAnswerBar";
import { VoiceStatusPanel } from "@/components/VoiceStatusPanel";
import { listActivities, recordActivity } from "@/lib/activities";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { companionSaved, transact } from "@/lib/db/localStore";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formCopy, NOT_RECORDED, showValue } from "@/lib/forms/copy";
import { parseAnswer, parseForm, type FieldReading, type FormReadings, type FormValue } from "@/lib/forms/parse";
import { FORMS, getForm, pick, type FormField, type FormId, type FormSchema } from "@/lib/forms/schemas";
import { handOverControl, useGuideActions } from "@/lib/guide/bus";
import { listHouseholds } from "@/lib/households";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { listMembers } from "@/lib/members";
import { getProgrammeDef } from "@/lib/programmes";
import { recordFormHref } from "@/lib/routes";
import { speak, stopSpeaking } from "@/lib/speak";
import { detectIntent } from "@/lib/spokenIntent";
import type { HouseholdProfile, InputMode, MemberProfile, UniversalActivity } from "@/lib/types";
import { useVoiceSession } from "@/lib/useVoiceSession";

const ICONS: Record<FormId, React.ReactNode> = {
  newborn: <Baby size={22} aria-hidden="true" />,
  child: <Syringe size={22} aria-hidden="true" />,
  general: <Thermometer size={22} aria-hidden="true" />,
  ncd: <HeartPulse size={22} aria-hidden="true" />,
};

/** An unfinished form lives in this tab only, so an offline page change or reload does not lose it. */
interface FormDraft {
  text: string;
  answers: FormReadings;
  mode: InputMode | null;
  householdId: string;
  person: string;
}
const draftKey = (form: FormId) => `asha.form_draft.${form}`;
function loadDraft(form: FormId): FormDraft | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(draftKey(form)) ?? "null") as FormDraft | null;
    return d && typeof d.text === "string" && d.answers && typeof d.answers === "object" ? d : null;
  } catch {
    return null;
  }
}
function keepDraft(form: FormId, d: FormDraft | null): void {
  try {
    if (d) sessionStorage.setItem(draftKey(form), JSON.stringify(d));
    else sessionStorage.removeItem(draftKey(form));
  } catch {
    // The form still works, it just will not survive a reload.
  }
}

function Chooser({ householdId }: { householdId: string }) {
  const [lang] = useAppLang();
  const c = formCopy(lang);
  const cards = [
    {
      href: householdId ? `/visit?householdId=${encodeURIComponent(householdId)}` : "/visit",
      label: c.pregnancy,
      sub: getTranslations(lang).visit.headerTitle,
      icon: <Users size={22} aria-hidden="true" />,
    },
    ...FORMS.map((f) => ({
      href: recordFormHref(f.id, householdId || undefined),
      label: pick(f.label, lang),
      sub: `${f.fields.length} ${c.fieldsCount}`,
      icon: ICONS[f.id],
    })),
  ];
  return (
    <AppShell>
      <TopBar title={c.title} showBack />
      <main className="page-content space-y-5">
        <div className="space-y-1">
          <h1 className="page-title text-[26px] sm:text-[32px]">{c.choose}</h1>
          <p className="text-[15px] text-ink-soft">{c.chooseHint}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cards.map((x) => (
            <Link key={x.href} href={x.href} className="card card-hover p-4 flex items-center gap-3.5 min-h-[76px]" style={{ textDecoration: "none" }}>
              <span className="shrink-0 text-[var(--accent-text)]">{x.icon}</span>
              <span className="min-w-0">
                <span className="block font-bold text-[16px] text-ink">{x.label}</span>
                <span className="block text-[13px] text-ink-soft">{x.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      </main>
    </AppShell>
  );
}

function FieldCard({
  field,
  reading,
  previous,
  asking,
  onSet,
}: {
  field: FormField;
  reading: FieldReading | undefined;
  previous: FormValue | undefined;
  asking: boolean;
  onSet: (r: FieldReading) => void;
}) {
  const [lang] = useAppLang();
  const c = formCopy(lang);
  const [editing, setEditing] = useState(false);
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState(false);
  const label = pick(field.label, lang);
  const set = (value: FormValue | null) => {
    onSet({ status: value === null ? "not_recorded" : "heard", value, phrase: reading?.phrase ?? "" });
    setEditing(false);
  };
  const check = reading?.status === "check";

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    const r = field.type === "date" && typed ? ({ status: "heard", value: typed, phrase: typed } as FieldReading) : parseAnswer(field, typed);
    if (!r || (r.status === "check" && r.value === null)) return setBad(true);
    onSet(r);
    setEditing(false);
  }

  return (
    <li
      data-field={field.id}
      data-status={reading?.status ?? "empty"}
      className={`card p-3.5 space-y-2 min-w-0 ${check ? "!border-[var(--amber-dk)]" : asking ? "!border-[var(--accent)]" : ""}`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-ink-soft break-words">{label}</p>
          <p className={`text-[18px] font-bold break-words ${reading && reading.status !== "not_recorded" ? "text-ink" : "!font-medium !text-[15px] text-ink-faint"}`}>
            {reading ? (reading.value === null && check ? "–" : showValue(field, reading.value, lang)) : c.empty}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTyped("");
            setBad(false);
            setEditing((v) => !v);
          }}
          aria-expanded={editing}
          aria-label={`${c.edit}: ${label}`}
          className="btn-ghost min-w-[44px] min-h-[44px] p-2 shrink-0"
        >
          <Pencil size={16} aria-hidden="true" />
        </button>
      </div>

      {reading?.phrase && (
        <p className="text-[12.5px] text-ink-soft break-words">
          {c.heard}: &ldquo;{reading.phrase}&rdquo;
          {reading.correctedFrom !== undefined && ` · ${c.correctedFrom}: ${showValue(field, reading.correctedFrom, lang)}`}
        </p>
      )}
      {previous !== undefined && previous !== NOT_RECORDED && (
        <p className="text-[12.5px] text-ink-soft break-words">
          {c.lastTime}: {showValue(field, previous, lang)}
        </p>
      )}

      {check && !editing && (
        <div className="space-y-2">
          <p className="text-[13.5px] font-semibold text-[var(--amber-dk)]">
            {reading.reason === "vague_date" ? c.vagueDate : reading.reason === "two_values" ? c.twoValues : c.range}
          </p>
          {reading.value !== null && (
            <div className="flex flex-wrap gap-2">
              {[reading.value, ...(reading.other !== undefined ? [reading.other] : [])].map((v) => (
                <button key={String(v)} type="button" onClick={() => set(v)} className="btn-secondary !min-h-[44px] text-[14px]">
                  {reading.other === undefined ? c.right : showValue(field, v, lang)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {field.type === "bool" && (
              <>
                <button type="button" onClick={() => set(true)} className="btn-secondary !min-h-[44px]">{c.yes}</button>
                <button type="button" onClick={() => set(false)} className="btn-secondary !min-h-[44px]">{c.no}</button>
              </>
            )}
            <button type="button" onClick={() => set(null)} className="btn-ghost !min-h-[44px] text-[14px]">{c.notRecorded}</button>
          </div>
          {field.type !== "bool" && (
            <form onSubmit={submitTyped} className="flex gap-2">
              <input
                type={field.type === "date" ? "date" : "text"}
                min={field.type === "date" ? todayISO() : undefined}
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  setBad(false);
                }}
                aria-label={label}
                className="input-field flex-1 min-w-0"
              />
              <button type="submit" disabled={!typed.trim()} className="btn-primary !px-4 shrink-0">{c.set}</button>
            </form>
          )}
          {bad && <p role="alert" className="text-[13px] text-[var(--red-dk)]">{c.notUnderstood}</p>}
        </div>
      )}
    </li>
  );
}

function VoiceForm({ schema, paramHousehold, listen }: { schema: FormSchema; paramHousehold: string; listen: boolean }) {
  const router = useRouter();
  const [lang] = useAppLang();
  const c = formCopy(lang);
  const formName = pick(schema.label, lang);

  const [households, setHouseholds] = useState<HouseholdProfile[]>([]);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [activities, setActivities] = useState<UniversalActivity[]>([]);
  const [householdId, setHouseholdId] = useState(paramHousehold);
  const [person, setPerson] = useState("");
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [answers, setAnswers] = useState<FormReadings>({});
  const [mode, setMode] = useState<InputMode | null>(null);
  const [restored, setRestored] = useState(false);
  const [askId, setAskId] = useState<string | null>(null);
  const [askRound, setAskRound] = useState(0);
  const [askNote, setAskNote] = useState("");
  const [micSignal, setMicSignal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<UniversalActivity | null>(null);

  useLocalData(() => {
    seedDemoDataIfNeeded();
    setHouseholds(listHouseholds());
    setMembers(listMembers());
    setActivities(listActivities({ module: schema.module }));
  });

  useEffect(() => {
    const d = loadDraft(schema.id);
    // A draft for another household is not this one's.
    if (d && (!paramHousehold || !d.householdId || d.householdId === paramHousehold)) {
      setText(d.text);
      setAnswers(d.answers);
      setMode(d.mode);
      setPerson(d.person);
      setHouseholdId(paramHousehold || d.householdId);
    }
    setRestored(true);
  }, [schema.id, paramHousehold]);
  useEffect(() => {
    if (!restored || saved) return;
    const empty = !text && Object.keys(answers).length === 0;
    keepDraft(schema.id, empty ? null : { text, answers, mode, householdId, person });
  }, [restored, saved, schema.id, text, answers, mode, householdId, person]);

  const readings = useMemo<FormReadings>(
    () => ({ ...parseForm(schema, `${text} ${interim}`.trim()), ...answers }),
    [schema, text, interim, answers]
  );
  const open = schema.fields.filter((f) => !readings[f.id] || readings[f.id].status === "check");
  const checks = schema.fields.filter((f) => readings[f.id]?.status === "check");
  const filled = schema.fields.length - open.length;
  const household = households.find((h) => h.id === householdId) ?? null;
  const previous = activities.find(
    (a) => a.household_id === householdId && a.subtype === schema.subtype && (!person.trim() || a.member_name === person.trim())
  );

  const safety = useMemo(() => {
    const settled: Record<string, unknown> = {};
    const heard = { ...parseForm(schema, text), ...answers };
    for (const f of schema.fields) if (heard[f.id]?.status === "heard") settled[f.id] = heard[f.id].value;
    return { hits: screenForm(schema.module, settled), readings: formReadings(settled) };
  }, [schema, text, answers]);

  /** Anything simulated keeps the whole entry simulated. */
  const heardBy = (next: "microphone" | "typed") =>
    setMode((m) => (m === "simulated" || m === next ? m : m === null ? next : "microphone_edited"));

  const voice = useVoiceSession({
    lang,
    onEvent: (ev) => {
      if (ev.kind === "interim") return setInterim(ev.text);
      setInterim("");
      if (handOverControl(ev.text)) return; // "save karo", "teekakaran kholo"
      setText((prev) => `${prev} ${ev.text}`.trim());
      heardBy("microphone");
    },
  });

  const alert = (
    <SafetyAlert
      subject={{
        household,
        personName: person.trim() || household?.name || "",
        module: schema.module,
        ...safety,
        simulated: mode === "simulated",
      }}
      aloud={mode !== null && mode !== "typed"}
      quiet={!voice.active && askId === null}
    />
  );

  function dictate() {
    stopAsking();
    stopSpeaking();
    voice.start();
  }

  // ── Asking for what is left ──
  const speaking = useRef(0);
  function stopAsking() {
    speaking.current++;
    stopSpeaking();
    setAskId(null);
    setAskNote("");
  }
  function ask(f: FormField, note = "") {
    const turn = ++speaking.current;
    setAskNote(note);
    setAskId(f.id);
    setAskRound((n) => n + 1);
    const r = readings[f.id];
    const question = r?.status === "check" && r.value !== null ? `${pick(f.label, lang)} ${showValue(f, r.value, lang)}. ${c.range}` : `${pick(f.label, lang)}?`;
    speak(note || question, lang, () => {
      if (turn === speaking.current) setMicSignal((n) => n + 1);
    });
  }
  function askNext() {
    voice.stop();
    const first = open[0];
    if (first) ask(first);
    else {
      stopAsking();
      setAskNote(c.askDone);
    }
  }
  function onAnswer(said: string, source: "voice" | "typed") {
    const f = schema.fields.find((x) => x.id === askId);
    if (!f) return;
    const before = readings[f.id];
    const agrees = before?.status === "check" && before.value !== null && before.other === undefined && detectIntent(said) === "yes";
    const r: FieldReading | null = agrees ? { ...before, status: "heard", reason: undefined } : parseAnswer(f, said);
    if (!r) return ask(f, c.notUnderstood);
    heardBy(source === "voice" ? "microphone" : "typed");
    setAnswers((a) => ({ ...a, [f.id]: r }));
    if (r.status === "check") {
      setAskNote(r.reason === "vague_date" ? c.vagueDate : c.range);
      setAskRound((n) => n + 1);
      speak(r.reason === "vague_date" ? c.vagueDate : `${showValue(f, r.value, lang)}. ${c.range}`, lang, () => setMicSignal((n) => n + 1));
      return;
    }
    const next = open.filter((x) => x.id !== f.id)[0];
    if (next) return ask(next);
    stopAsking();
    setAskNote(c.askDone);
    speak(c.askDone, lang);
  }
  useEffect(() => () => stopSpeaking(), []);

  // ── Saving ──
  const anything = Object.values(readings).some((r) => r.status === "heard");
  const blocked = !household
    ? c.needHousehold
    : checks[0]
    ? `${pick(checks[0].label, lang)}: ${readings[checks[0].id].reason === "vague_date" ? c.vagueDate : `${showValue(checks[0], readings[checks[0].id].value, lang)}. ${c.range}`}`
    : !anything
    ? c.nothingYet
    : null;

  async function save(): Promise<boolean> {
    if (blocked || saving || !household) return false;
    setSaving(true);
    setFailed(false);
    voice.stop();
    stopAsking();
    const at = new Date().toISOString();
    const fields: Record<string, FormValue> = {};
    for (const f of schema.fields) fields[f.id] = readings[f.id]?.value ?? NOT_RECORDED;
    const nextVisit = readings.next_visit?.value;
    const simulated = mode === "simulated";
    // Replayed speech never reaches the cloud: only a demo household gets a follow-up from it.
    const followUp = typeof nextVisit === "string" && (!simulated || Boolean(household.is_demo));
    try {
      const activity = await transact(() =>
        recordActivity({
          module: schema.module,
          subtype: schema.subtype,
          household_id: household.id,
          member_id: members.find((m) => m.household_id === household.id && m.name === person.trim())?.id,
          member_name: person.trim() || undefined,
          occurred_at: todayISO(),
          input_mode: mode ?? "typed",
          fields,
          notes: text,
          follow_up_required: followUp,
          follow_up_date: followUp ? String(nextVisit) : undefined,
          follow_up_title: `${formName}${person.trim() ? ` – ${person.trim()}` : ""}`,
          correction_history: schema.fields.flatMap((f) => {
            const r = readings[f.id];
            return r?.correctedFrom === undefined ? [] : [{ field: f.id, from: r.correctedFrom, to: r.value, at }];
          }),
          confirmed: true,
        })
      );
      await companionSaved();
      keepDraft(schema.id, null);
      setSaved(activity);
      window.scrollTo?.({ top: 0 });
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function clear() {
    voice.abort();
    stopAsking();
    setText("");
    setInterim("");
    setAnswers({});
    setMode(null);
  }

  const firstCheck = checks[0];
  useGuideActions({
    householdId: householdId || undefined,
    dictate: saved ? undefined : dictate,
    save: saved || blocked ? undefined : save,
    saveBlocked:
      saved || !blocked
        ? undefined
        : {
            text: blocked,
            confirm:
              household && firstCheck && readings[firstCheck.id].value !== null && readings[firstCheck.id].other === undefined
                ? () => setAnswers((a) => ({ ...a, [firstCheck.id]: { ...readings[firstCheck.id], status: "heard", reason: undefined } }))
                : undefined,
          },
    next: saved || open.length === 0 ? undefined : askNext,
    correct: saved
      ? undefined
      : (said) => {
          const heard = parseForm(schema, said);
          const ids = Object.keys(heard);
          if (ids.length === 0) return c.notUnderstood;
          setAnswers((a) => ({ ...a, ...heard }));
          heardBy("microphone");
          return schema.fields.filter((f) => heard[f.id]).map((f) => `${pick(f.label, lang)}: ${showValue(f, heard[f.id].value, lang)}.`).join(" ");
        },
    discard: clear,
  });

  // "Teekakaran kholo" in the Voice Guide: open the microphone once, without another tap.
  const dictateRef = useRef(dictate);
  dictateRef.current = dictate;
  useEffect(() => {
    if (!listen) return;
    const timer = setTimeout(() => {
      window.history.replaceState(null, "", recordFormHref(schema.id, paramHousehold || undefined));
      dictateRef.current();
    }, 150);
    return () => clearTimeout(timer);
  }, [listen, schema.id, paramHousehold]);

  if (saved) {
    const nextVisit = saved.follow_up_date;
    return (
      <AppShell>
        <TopBar title={formName} showBack />
        <main className="page-content space-y-4">
          <section className="card p-5 space-y-3" role="status">
            <p className="flex items-center gap-2.5 font-bold text-[20px] text-ink">
              <CheckCircle2 size={24} className="shrink-0 text-[var(--green-dk)]" aria-hidden="true" />
              {getTranslations(lang).off.sync.savedHere}
            </p>
            <p className="text-[15px] text-ink">
              {household?.name}
              {saved.member_name ? ` – ${saved.member_name}` : ""} · {formName} · {formatDisplayDate(saved.occurred_at)}
            </p>
            {nextVisit && (
              <p className="text-[15px] text-ink">
                {pick(schema.fields.find((f) => f.id === "next_visit")!.label, lang)}: {formatDisplayDate(nextVisit)}
              </p>
            )}
            {saved.input_mode === "simulated" && <span className="badge badge-amber">{c.simulated}</span>}
            <p className="text-[13.5px] text-ink-soft">{c.phoneOnly}</p>
            <SyncStatusLine />
          </section>
          {alert}
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="btn-accent" onClick={() => router.push(recordFormHref(undefined, householdId))}>{c.another}</button>
            <Link href={`/programmes?tab=${schema.module}`} className="btn-secondary" style={{ textDecoration: "none" }}>{c.seeAll}</Link>
          </div>
        </main>
      </AppShell>
    );
  }

  const asked = schema.fields.find((f) => f.id === askId);
  return (
    <AppShell>
      <TopBar title={formName} showBack />
      <main className="page-content space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="page-title text-[24px] sm:text-[30px]">{formName}</h1>
          {mode && <InputModeTag mode={mode} size="sm" />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1 min-w-0">
            <span className="text-[13px] font-semibold text-ink">{c.household}</span>
            <select className="input-field w-full" value={householdId} onChange={(e) => setHouseholdId(e.target.value)}>
              <option value="">{c.chooseHousehold}</option>
              {households.map((h) => (
                <option key={h.id} value={h.id}>{h.name}{h.village ? ` (${h.village})` : ""}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 min-w-0">
            <span className="text-[13px] font-semibold text-ink">{c.person}</span>
            <input className="input-field w-full" list="record-people" value={person} onChange={(e) => setPerson(e.target.value)} />
            <datalist id="record-people">
              {members.filter((m) => m.household_id === householdId).map((m) => <option key={m.id} value={m.name} />)}
            </datalist>
          </label>
        </div>

        <section className="card p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {voice.supported && (
              <button
                type="button"
                onClick={() => (voice.active ? voice.stop() : dictate())}
                aria-pressed={voice.active}
                className={`${voice.active ? "btn-secondary" : "btn-accent"} gap-2 !min-h-[56px] !px-6 text-[16px]`}
              >
                {voice.active ? <Square size={18} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
                {voice.active ? c.stop : c.speak}
              </button>
            )}
            <button type="button" onClick={asked ? stopAsking : askNext} disabled={!asked && open.length === 0} className="btn-secondary gap-2 !min-h-[56px]">
              <MessageCircleQuestion size={18} aria-hidden="true" />
              {asked ? c.askStop : c.askRest}
            </button>
          </div>
          <VoiceStatusPanel voice={voice} lang={lang} hasText={!!text} onRetry={dictate} />

          {asked && (
            <div className="space-y-2 rounded-xl border border-[var(--accent)] p-3" aria-live="polite">
              <p className="font-bold text-[17px] text-ink">{pick(asked.label, lang)}?</p>
              {askNote && <p className="text-[14px] text-[var(--amber-dk)]">{askNote}</p>}
              <VoiceAnswerBar
                lang={lang}
                answerKey={`${asked.id}:${askRound}`}
                autoStartSignal={micSignal}
                onAnswer={onAnswer}
                onInteract={() => {
                  speaking.current++;
                  stopSpeaking();
                }}
                placeholder={c.answer}
                inputLabel={`${c.answer}: ${pick(asked.label, lang)}`}
              />
            </div>
          )}
          {!asked && askNote && <p className="text-[14px] font-semibold text-ink" role="status">{askNote}</p>}

          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">{c.words}</span>
            <textarea
              rows={3}
              className="input-field w-full"
              value={interim ? `${text} ${interim}`.trim() : text}
              placeholder={c.wordsHint}
              onChange={(e) => {
                voice.abort();
                setInterim("");
                setText(e.target.value);
                heardBy("typed");
              }}
            />
          </label>
          {text || Object.keys(answers).length > 0 ? (
            <button type="button" onClick={clear} className="btn-ghost text-[14px]">{c.clear}</button>
          ) : (
            <div className="space-y-2">
              <p className="text-[14px] text-ink-soft">
                <span className="font-semibold text-ink">{c.sayLike}:</span> {pick(schema.example, lang)}
              </p>
              <button
                type="button"
                className="btn-ghost text-[13.5px]"
                onClick={() => {
                  setMode("simulated");
                  setText(pick(schema.example, lang));
                }}
              >
                {c.tryExample}
              </button>
            </div>
          )}
        </section>

        {alert}
        <p className="text-[14px] font-semibold text-ink" role="status">
          {filled} / {schema.fields.length} {c.fieldsCount}
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 list-none p-0 m-0">
          {schema.fields.map((f) => (
            <FieldCard
              key={f.id}
              field={f}
              reading={readings[f.id]}
              previous={previous?.fields[f.id]}
              asking={f.id === askId}
              onSet={(r) => {
                heardBy("typed");
                setAnswers((a) => ({ ...a, [f.id]: r }));
              }}
            />
          ))}
        </ul>

        <p className="text-[13px] text-ink-soft">
          {schema.id === "child" ? c.cardOnly : getProgrammeDef(schema.module).boundaryNote[lang]}
        </p>
        <div className="space-y-2">
          {blocked && <p className="text-[14px] text-[var(--amber-dk)]" role="status">{blocked}</p>}
          {failed && <p className="text-[14px] text-[var(--red-dk)]" role="alert">{c.saveFailed}</p>}
          <button type="button" onClick={() => void save()} disabled={!!blocked || saving} className="btn-accent w-full min-h-[56px] gap-2">
            <Check size={19} aria-hidden="true" />
            {c.save}
          </button>
          <p className="text-[13px] text-ink-soft">{c.saveNote}</p>
        </div>
      </main>
    </AppShell>
  );
}

function RecordInner() {
  const params = useSearchParams();
  const schema = getForm(params.get("form"));
  const householdId = params.get("householdId") ?? "";
  if (!schema) return <Chooser householdId={householdId} />;
  return <VoiceForm key={`${schema.id}:${householdId}`} schema={schema} paramHousehold={householdId} listen={params.get("listen") === "1"} />;
}

export default function RecordPage() {
  return (
    <Suspense fallback={null}>
      <RecordInner />
    </Suspense>
  );
}
