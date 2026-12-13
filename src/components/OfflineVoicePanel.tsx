/**
 * OfflineVoicePanel – which voice recognition is used now, downloading it for offline use (size
 * shown, only on a tap, can be cancelled), and the promise to keep the voice on this phone.
 */

"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { getLangOption, type AppLang } from "@/lib/lang";
import { useOnlineStatus } from "@/lib/pwa";
import {
  cancelInstall,
  getModelState,
  installModel,
  modelLang,
  refreshModels,
  removeModel,
  subscribeModels,
} from "@/lib/voice/models";
import { getOnlyDevice, installPack, setOnlyDevice, useProvider } from "@/lib/voice/providers";

const mb = (bytes: number) => Math.round(bytes / 1e6);

export function OfflineVoicePanel() {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.voice;
  const online = useOnlineStatus();
  const { mode, pack } = useProvider(lang);
  const [models, setModels] = useState(getModelState);
  const [onlyDevice, setOnly] = useState(false);

  useEffect(() => {
    setOnly(getOnlyDevice());
    const stop = subscribeModels(() => setModels(getModelState()));
    void refreshModels();
    return stop;
  }, []);

  const { installed, offered, busy, error } = models;
  const here = installed[modelLang(lang)];
  const size = offered?.[modelLang(lang)];

  return (
    <section className="card p-4 sm:p-5 space-y-3 min-w-0" aria-label={s.title}>
      <h2 className="font-bold text-[17px] text-ink">{s.title}</h2>
      <p className="text-[14px] text-ink" role="status">
        {getLangOption(lang).label}: <strong>{s.mode[mode]}</strong>
      </p>

      {here !== undefined ? (
        <p className="text-[14px] text-ink-soft">{s.installed(mb(here))}</p>
      ) : busy ? (
        <div className="space-y-2">
          <p className="text-[14px] text-ink">{s.downloading(mb(busy.done), mb(busy.total))}</p>
          <progress className="w-full" max={busy.total || 1} value={busy.done} aria-label={s.title} />
          <Button variant="secondary" onClick={cancelInstall}>
            {s.cancel}
          </Button>
        </div>
      ) : pack === "available" ? (
        <p className="text-[14px] text-ink-soft">{s.packReady}</p>
      ) : pack === "downloading" ? (
        <p className="text-[14px] text-ink-soft">{s.packLoading}</p>
      ) : pack === "downloadable" ? (
        <div className="space-y-2">
          <p className="text-[14px] text-ink-soft">{s.packOffer}</p>
          <Button variant="secondary" disabled={!online} onClick={() => void installPack(lang)}>
            {s.packInstall}
          </Button>
        </div>
      ) : size !== undefined ? (
        <div className="space-y-2">
          <p className="text-[14px] text-ink-soft">{s.offer(mb(size))}</p>
          {lang === "en" && <p className="text-[14px] text-ink-soft">{s.englishWeak}</p>}
          {!online && <p className="text-[14px] text-ink-soft">{s.needsNet}</p>}
          <Button variant="secondary" disabled={!online} onClick={() => void installModel(modelLang(lang))}>
            {s.download(mb(size))}
          </Button>
        </div>
      ) : (
        <p className="text-[14px] text-ink-soft">{lang === "mr" ? s.noMarathi : s.notOffered}</p>
      )}
      {error && error !== "cancelled" && (
        <p role="alert" className="text-[14px] font-semibold text-[var(--red-dk)]">
          {s.err[error]}
        </p>
      )}

      <label className="flex items-start gap-3 min-h-[44px] py-1 cursor-pointer">
        <input
          type="checkbox"
          checked={onlyDevice}
          onChange={(e) => {
            setOnlyDevice(e.target.checked);
            setOnly(e.target.checked);
          }}
          className="mt-1 w-5 h-5 shrink-0 accent-[var(--accent)]"
        />
        <span className="text-[14px] text-ink min-w-0">
          <strong className="block">{s.onlyDevice}</strong>
          <span className="text-ink-soft">{s.onlyDeviceHelp}</span>
        </span>
      </label>

      {(Object.keys(installed) as AppLang[]).length > 0 && !busy && (
        <div className="flex flex-wrap gap-2">
          {(Object.keys(installed) as AppLang[]).map((l) => (
            <button key={l} type="button" className="btn-ghost" onClick={() => void removeModel(l)}>
              {s.remove(getLangOption(l).label)}
            </button>
          ))}
        </div>
      )}
      <p className="text-[13px] text-ink-soft">{s.note}</p>
    </section>
  );
}
