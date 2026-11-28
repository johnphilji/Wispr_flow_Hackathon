/**
 * Icon – thin wrapper over lucide-react with consistent stroke and aria-hidden defaults.
 */

"use client";

import React from "react";
import {
  ArrowLeft,
  Home,
  Mic,
  Square,
  Check,
  AlertTriangle,
  HelpCircle,
  Minus,
  Plus,
  X,
  Pencil,
  Trash2,
  Printer,
  Copy,
  Volume2,
  Send,
  Globe,
  ChevronDown,
  FileText,
} from "lucide-react";

export type IconName =
  | "back"
  | "home"
  | "mic"
  | "stop"
  | "check"
  | "warning"
  | "help"
  | "minus"
  | "plus"
  | "close"
  | "edit"
  | "trash"
  | "print"
  | "copy"
  | "speaker"
  | "send"
  | "globe"
  | "chevron-down"
  | "file";

const ICON_MAP = {
  back: ArrowLeft,
  home: Home,
  mic: Mic,
  stop: Square,
  check: Check,
  warning: AlertTriangle,
  help: HelpCircle,
  minus: Minus,
  plus: Plus,
  close: X,
  edit: Pencil,
  trash: Trash2,
  print: Printer,
  copy: Copy,
  speaker: Volume2,
  send: Send,
  globe: Globe,
  "chevron-down": ChevronDown,
  file: FileText,
} as const;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  "aria-hidden"?: boolean;
}

export function Icon({
  name,
  size = 20,
  className = "",
  "aria-hidden": ariaHidden = true,
}: IconProps) {
  const Component = ICON_MAP[name];
  return (
    <Component
      size={size}
      strokeWidth={2}
      className={className}
      aria-hidden={ariaHidden}
    />
  );
}

