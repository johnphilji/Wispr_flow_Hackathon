/**
 * StatusPill – status indicator with icon + text (never colour alone), localized.
 */

"use client";

import React from "react";
import type { Status } from "@/lib/types";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { Icon, type IconName } from "./Icon";

interface StatusPillProps {
  status: Status;
}

const STATUS_STYLE: Record<Status, { icon: IconName; className: string }> = {
  confirmed: {
    icon: "check",
    className: "bg-[#16213A] text-[#F4F4F5] border-transparent",
  },
  extracted: {
    icon: "check",
    className: "bg-[#16213A] text-[#F4F4F5] border-transparent",
  },
  assumed: {
    icon: "help",
    className: "bg-[#2A1C0E] text-[#F5B454] border-transparent",
  },
  needs_check: {
    icon: "warning",
    className: "bg-[#2E1512] text-[#FF8A70] border-transparent",
  },
  not_recorded: {
    icon: "minus",
    className: "bg-[#26262B] text-[#A1A1AA] border-transparent",
  },
  missing: {
    icon: "help",
    className:
      "bg-transparent text-[#A1A1AA] border-[1.5px] border-dashed border-line",
  },
};

export function StatusPill({ status }: StatusPillProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const cfg = STATUS_STYLE[status];

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-caption font-semibold shrink-0",
        cfg.className,
      ].join(" ")}
    >
      <Icon name={cfg.icon} size={15} />
      <span>{t.statuses[status]}</span>
    </span>
  );
}
