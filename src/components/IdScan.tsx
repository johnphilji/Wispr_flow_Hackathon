/**
 * IdScan – Photo of a card → cover the number → read it now, or keep it for when there is internet.
 * The covered part is cut away on the phone; only the rest is ever sent or stored.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, ShieldCheck } from "lucide-react";
import type { IdPerson } from "@/lib/ai/idCard";
import { idCopy } from "@/lib/idCopy";
import { readCard } from "@/lib/idScans";
import type { AppLang } from "@/lib/lang";

const MAX_WIDTH = 1024;

/** Only the band between the covers, small enough for a slow network. */
function visiblePart(img: HTMLImageElement, top: number, bottom: number): string {
  const y = (img.naturalHeight * top) / 100;
  const h = img.naturalHeight * (1 - (top + bottom) / 100);
  const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(img, 0, y, img.naturalWidth, h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function IdScan({ lang, online, onRead, onKeep }: {
  lang: AppLang;
  online: boolean;
  onRead: (p: IdPerson) => void;
  /** Keep the photo for later; only offered without internet. */
  onKeep: (image: string) => void;
}) {
  const c = idCopy(lang);
  const [src, setSrc] = useState<string | null>(null);
  const [top, setTop] = useState(15);
  const [bottom, setBottom] = useState(35);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"readFailed" | "badPhoto" | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);

  async function use() {
    const img = imgRef.current;
    if (!img?.naturalWidth) return setProblem("badPhoto");
    const image = visiblePart(img, top, bottom);
    if (!online) {
      setSrc(null);
      onKeep(image);
      return;
    }
    setBusy(true);
    setProblem(null);
    const person = await readCard(image);
    if (!alive.current) return;
    setBusy(false);
    if (!person) return setProblem("readFailed");
    setSrc(null);
    onRead(person);
  }

  return (
    <div className="rounded-2xl border border-line p-3.5 space-y-3 min-w-0">
      <label className="btn-secondary w-full gap-2 !min-h-[52px] cursor-pointer">
        <Camera size={19} aria-hidden="true" />
        {src ? c.scanAgain : c.scan}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={c.takePhoto}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setAgreed(false);
            setProblem(null);
            setSrc(URL.createObjectURL(file));
          }}
        />
      </label>
      {src && (
        <>
          <p className="text-[15px] font-semibold">{c.cover}</p>
          <p className="text-[13.5px] text-ink-soft">{c.coverHint}</p>
          <div className="relative overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imgRef} src={src} alt="" className="block w-full" onError={() => setProblem("badPhoto")} />
            <div className="absolute inset-x-0 top-0 bg-black" style={{ height: `${top}%` }} />
            <div className="absolute inset-x-0 bottom-0 bg-black" style={{ height: `${bottom}%` }} />
          </div>
          {([["top", top, setTop, bottom], ["bottom", bottom, setBottom, top]] as const).map(([k, value, set, other]) => (
            <label key={k} className="block">
              <span className="text-[14px] font-semibold">{c[k]}</span>
              <input
                type="range"
                min={0}
                max={85}
                value={value}
                onChange={(e) => {
                  set(Math.min(Number(e.target.value), 90 - other));
                  setAgreed(false); // what is visible has changed
                }}
                className="w-full min-h-[40px] accent-[var(--accent)]"
              />
            </label>
          ))}
          <label className="flex items-start gap-3 min-h-[48px] text-[15px]">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="w-6 h-6 shrink-0" />
            {c.agree}
          </label>
          <button type="button" disabled={!agreed || busy} onClick={() => void use()} className="btn-primary w-full !min-h-[52px]">
            {busy ? c.reading : online ? c.read : c.keep}
          </button>
        </>
      )}
      {problem && <p role="alert" className="text-[14px] text-[var(--red-dk)]">{c[problem]}</p>}
      <p className="flex items-start gap-2 text-[13px] text-ink-soft">
        <ShieldCheck size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        {online ? c.goes : c.stays}
      </p>
    </div>
  );
}
