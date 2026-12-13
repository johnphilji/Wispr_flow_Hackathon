/** OnlineVoiceButton – Leaves "only on this phone", by her own tap, when no offline voice is here. */

"use client";

import React from "react";
import { Mic } from "lucide-react";
import { useOnlineStatus } from "@/lib/pwa";
import { allowOnlineVoice } from "@/lib/villageMode";

export function OnlineVoiceButton({ label, onDone }: { label: string; onDone: () => void }) {
  const online = useOnlineStatus();
  if (!online) return null;
  return (
    <button
      type="button"
      onClick={() => {
        allowOnlineVoice();
        onDone();
      }}
      className="btn-accent gap-2 !min-h-[48px]"
    >
      <Mic size={17} aria-hidden="true" />
      {label}
    </button>
  );
}
