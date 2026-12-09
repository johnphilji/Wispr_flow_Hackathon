/**
 * DeliveryCard – worker explicitly records a delivery date & place; the HBNC newborn home-visit
 * schedule is previewed, then added as follow-ups on confirmation. No clinical content.
 */

"use client";

import React, { useMemo, useState } from "react";
import { Baby } from "lucide-react";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { buildHbncSchedule, isValidDeliveryDate, scheduleHbncVisits } from "@/lib/hbnc";
import { getTranslations, useAppLang } from "@/lib/i18n";
import type { DeliveryPlace, HouseholdProfile } from "@/lib/types";

interface DeliveryCardProps {
  profile: HouseholdProfile;
  onScheduled: () => void;
}

export function DeliveryCard({ profile, onScheduled }: DeliveryCardProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const h = t.ops.hbnc;

  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [place, setPlace] = useState<DeliveryPlace>("institutional");
  const [result, setResult] = useState<string | null>(null);

  const today = todayISO();
  const valid = date !== "" && isValidDeliveryDate(date, today);
  const preview = useMemo(() => (valid ? buildHbncSchedule(date, place) : []), [valid, date, place]);
  const skipBefore = addDaysISO(today, -7);
  const skippedCount = preview.filter((v) => v.due_date < skipBefore).length;

  const placeLabel = (p: DeliveryPlace) => (p === "home" ? h.placeHome : h.placeInstitutional);

  function handleSchedule() {
    if (!valid) return;
    const { created } = scheduleHbncVisits({
      householdId: profile.id,
      deliveryDate: date,
      place,
      todayIso: today,
      titleFor: h.followUpTitle,
    });
    setResult(h.createdLine(created.length));
    setOpen(false);
    onScheduled();
  }

  return (
    <section className="card p-4 sm:p-5 space-y-3 min-w-0">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-[#2A1C0E] text-[#FF8A70] flex items-center justify-center shrink-0">
          <Baby size={18} aria-hidden="true" />
        </div>
        <h2 className="font-bold text-[16px] text-[#F4F4F5] min-w-0">{h.title}</h2>
      </div>

      {profile.delivery_date && (
        <p className="text-[14px] font-semibold text-[#F4F4F5]">
          {h.recordedLine(
            formatDisplayDate(profile.delivery_date),
            placeLabel(profile.delivery_place ?? "institutional")
          )}
        </p>
      )}
      {result && (
        <p role="status" className="rounded-xl p-2.5 text-[14px] font-semibold bg-[#0F2A1C] text-[#5EE0A0]">
          {result}
        </p>
      )}

      {!open ? (
        <>
          {!profile.delivery_date && <p className="text-[14px] text-[#A1A1AA]">{h.intro}</p>}
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setResult(null);
              setDate(profile.delivery_date ?? "");
              setPlace(profile.delivery_place ?? "institutional");
            }}
            className="btn-secondary w-full sm:w-auto"
          >
            {h.recordBtn}
          </button>
        </>
      ) : (
        <div className="space-y-3">
          <label className="block space-y-1" htmlFor={`delivery-date-${profile.id}`}>
            <span className="text-[13px] font-semibold text-[#F4F4F5]">{h.deliveryDate}</span>
            <input
              id={`delivery-date-${profile.id}`}
              type="date"
              className="input-field w-full"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          {date !== "" && !valid && (
            <p className="text-[13px] font-semibold text-[#FF8A70]">{h.futureDateError}</p>
          )}

          <fieldset className="space-y-1.5">
            <legend className="text-[13px] font-semibold text-[#F4F4F5] mb-1">{h.place}</legend>
            <div className="flex flex-wrap gap-2">
              {(["institutional", "home"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={place === p}
                  onClick={() => setPlace(p)}
                  className="px-4 py-2 rounded-full text-[14px] font-semibold min-h-[40px]"
                  style={
                    place === p
                      ? { background: "var(--teal-800)", color: "#0A0A0B" }
                      : { background: "var(--bg-cream)", color: "var(--text-secondary)" }
                  }
                >
                  {placeLabel(p)}
                </button>
              ))}
            </div>
          </fieldset>

          {preview.length > 0 && (
            <div className="rounded-xl bg-[#1A1A1D] p-3 space-y-2">
              <p className="text-[13px] font-semibold text-[#F4F4F5]">{h.previewTitle}</p>
              <ul className="flex flex-wrap gap-1.5">
                {preview.map((v) => (
                  <li
                    key={v.day}
                    className={`badge ${v.due_date < skipBefore ? "badge-grey line-through" : "badge-teal"}`}
                  >
                    {h.dayLabel(v.day)} · {formatDisplayDate(v.due_date)}
                  </li>
                ))}
              </ul>
              {skippedCount > 0 && <p className="text-[12px] text-[#F5B454]">{h.skippedNote(skippedCount)}</p>}
            </div>
          )}

          <p className="text-[12px] text-[#A1A1AA]">{h.guidanceNote}</p>

          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" disabled={!valid} onClick={handleSchedule} className="btn-primary w-full sm:w-auto disabled:opacity-50">
              {h.scheduleBtn}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary w-full sm:w-auto">
              {h.cancelBtn}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
