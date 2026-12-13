/** /sos – Emergency calls, an SMS with her GPS position, her own contacts, and what short forms mean. */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Phone } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { HealthGuide } from "@/components/HealthGuide";
import { NearbyCare } from "@/components/NearbyCare";
import { CONTACT_ROLES, HELPLINES, cleanPhone, findPlace, getContacts, saveContacts, smsHref, sosMessage, type Contacts, type Place } from "@/lib/emergency";
import { useAppLang } from "@/lib/i18n";
import { sosCopy } from "@/lib/sosCopy";

export default function SosPage() {
  const [lang] = useAppLang();
  const c = sosCopy(lang);
  const [contacts, setContacts] = useState<Contacts>({});
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [state, setState] = useState<"idle" | "finding" | "ready" | "ready_no_place">("idle");
  const attempt = useRef(0);

  useEffect(() => {
    const saved = getContacts();
    setContacts(saved);
    setTyped(saved);
    return () => void (attempt.current += 1); // a late position must not open SMS from another screen
  }, []);

  function openSms(place: Place | null) {
    attempt.current += 1;
    setState(place ? "ready" : "ready_no_place");
    window.location.href = smsHref(contacts.trusted ?? contacts.anm, sosMessage(c.message, place, c.noPlace), navigator.userAgent);
  }

  async function sendLocation() {
    const mine = ++attempt.current;
    setState("finding");
    const place = await findPlace();
    if (mine === attempt.current) openSms(place);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const next: Contacts = {};
    for (const role of CONTACT_ROLES) {
      const text = (typed[role] ?? "").trim();
      if (!text) continue;
      const phone = cleanPhone(text);
      if (!phone) return setNote({ ok: false, text: `${c.roles[role]}: ${c.badPhone}` });
      next[role] = phone;
    }
    if (!saveContacts(next)) return setNote({ ok: false, text: c.notSaved });
    setContacts(next);
    setNote({ ok: true, text: c.saved });
  }

  return (
    <AppShell>
      <TopBar title={c.title} showBack />
      <main className="page-content space-y-5">
        <section className="card p-4 sm:p-5 space-y-3">
          <p className="text-[14.5px] text-ink-soft">{c.sub}</p>
          <a href="tel:112" className="flex items-center justify-center gap-3 w-full min-h-[68px] rounded-2xl text-[20px] font-bold bg-[var(--red-soft)] text-[var(--red-dk)] border-2 border-[var(--red-dk)]">
            <Phone size={24} aria-hidden="true" />
            {c.call}
          </a>
          <button type="button" onClick={sendLocation} disabled={state === "finding"} className="btn-accent w-full !min-h-[60px] !text-[17px]">
            {state === "finding" ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <MapPin size={20} aria-hidden="true" />}
            {state === "finding" ? c.finding : c.sms}
          </button>
          {state === "finding" && (
            <button type="button" onClick={() => openSms(null)} className="btn-secondary w-full min-h-[48px]">{c.skip}</button>
          )}
          <p role="status" className="text-[14px] text-ink-soft">
            {state === "ready" ? c.opened : state === "ready_no_place" ? c.openedNoPlace : c.smsHint}
          </p>
        </section>

        <section className="card p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-[18px] font-bold">{c.helplines}</h2>
            <p className="text-[13.5px] text-ink-soft">{c.helplinesHint}</p>
          </div>
          <ul className="grid sm:grid-cols-2 gap-2">
            {HELPLINES.filter((n) => n !== "112").map((n) => (
              <li key={n}>
                <a href={`tel:${n}`} className="flex items-center gap-3 min-h-[60px] px-4 rounded-2xl border border-line hover:bg-bg-deep">
                  <Phone size={18} className="shrink-0 text-ink-soft" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[18px] font-bold leading-tight">{n}</span>
                    <span className="block text-[13.5px] text-ink-soft">{c.lines[n]}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <NearbyCare lang={lang} />

        <form onSubmit={save} noValidate className="card p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-[18px] font-bold">{c.contacts}</h2>
            <p className="text-[13.5px] text-ink-soft">{c.contactsHint}</p>
          </div>
          {CONTACT_ROLES.map((role) => (
            <div key={role} className="flex items-end gap-2 min-w-0">
              <label className="flex-1 min-w-0 text-[14px] font-semibold">
                {c.roles[role]}
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={typed[role] ?? ""}
                  onChange={(e) => {
                    setTyped({ ...typed, [role]: e.target.value });
                    setNote(null);
                  }}
                  className="input-field mt-1 w-full !min-h-[52px] !text-[17px]"
                />
              </label>
              {contacts[role] && (
                <a href={`tel:${contacts[role]}`} aria-label={`${c.roles[role]} ${contacts[role]}`} className="btn-secondary shrink-0 !min-h-[52px] !w-[52px] !p-0 justify-center">
                  <Phone size={18} aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
          <button type="submit" className="btn-secondary w-full min-h-[52px]">{c.save}</button>
          {note && <p role={note.ok ? "status" : "alert"} className={`text-[14px] font-medium ${note.ok ? "text-ink-soft" : "text-[var(--red-dk)]"}`}>{note.text}</p>}
        </form>

        <HealthGuide lang={lang} />
      </main>
    </AppShell>
  );
}
