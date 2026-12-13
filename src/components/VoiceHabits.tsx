/** VoiceHabits – Two choices about talking with Saathi: hands-free, and the small sounds. */

"use client";

import React, { useEffect, useState } from "react";
import { useAppLang } from "@/lib/i18n";
import { handsFreeCopy } from "@/lib/tourCopy";
import { handsFree, setHandsFree } from "@/lib/voice/bargeIn";
import { setTones, tonesOn } from "@/lib/voice/tones";

export function VoiceHabits() {
  const [lang] = useAppLang();
  const c = handsFreeCopy(lang);
  const [free, setFree] = useState(false);
  const [sounds, setSounds] = useState(true);
  useEffect(() => {
    setFree(handsFree());
    setSounds(tonesOn());
  }, []);
  return (
    <section className="surface-card p-5 flex flex-wrap gap-x-6">
      <label className="flex items-center gap-2 min-h-[44px] text-[15px] text-ink">
        <input type="checkbox" checked={free} onChange={(e) => { setHandsFree(e.target.checked); setFree(e.target.checked); }} className="w-5 h-5" />
        {c.free}
      </label>
      <label className="flex items-center gap-2 min-h-[44px] text-[15px] text-ink">
        <input type="checkbox" checked={sounds} onChange={(e) => { setTones(e.target.checked); setSounds(e.target.checked); }} className="w-5 h-5" />
        {c.sounds}
      </label>
    </section>
  );
}
