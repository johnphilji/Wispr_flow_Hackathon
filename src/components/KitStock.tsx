/** KitStock – Plus and minus for each kit item. Shows only what she counted herself. */

"use client";

import React, { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { getKit, KIT_ITEMS, kitCopy, kitName, setKit, type KitItem, type KitStock as Stock } from "@/lib/kitStock";
import type { AppLang } from "@/lib/lang";

const MOST = 9999;

export function KitStock({ lang }: { lang: AppLang }) {
  const c = kitCopy(lang);
  const [stock, setStock] = useState<Stock>({});
  useEffect(() => setStock(getKit()), []);

  function change(id: KitItem, value: number) {
    const next = { ...getKit(), [id]: Math.min(MOST, Math.max(0, Math.round(value) || 0)) };
    if (setKit(next)) setStock(next);
  }
  return (
    <section className="card p-4 sm:p-5 space-y-2 min-w-0">
      <h2 className="text-[18px] font-bold">{c.title}</h2>
      <p className="text-[14px] text-ink-soft">{c.hint}</p>
      <ul className="divide-y divide-[var(--border)]">
        {KIT_ITEMS.map((id) => {
          const n = stock[id];
          const name = kitName(id, lang);
          return (
            <li key={id} className="flex items-center gap-2 py-2 min-w-0">
              <span className="flex-1 min-w-0 break-words text-[16px] font-semibold">
                {name}
                {n === 0 && <span className="block text-[13px] text-[var(--red-dk)]">{c.none}</span>}
              </span>
              <button type="button" disabled={!n} onClick={() => change(id, (n ?? 0) - 1)} aria-label={`${c.less}: ${name}`} className="btn-ghost min-w-[48px] min-h-[48px] justify-center">
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MOST}
                aria-label={name}
                value={n ?? ""}
                placeholder="–"
                onChange={(e) => change(id, Number(e.target.value))}
                className="input-field !w-[68px] text-center !px-1"
              />
              <button type="button" onClick={() => change(id, (n ?? 0) + 1)} aria-label={`${c.more}: ${name}`} className="btn-ghost min-w-[48px] min-h-[48px] justify-center">
                <Plus size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
