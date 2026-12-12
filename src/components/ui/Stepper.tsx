/**
 * Stepper – 3-segment progress indicator localized to the active language.
 */

"use client";

import React from "react";
import { getTranslations, useAppLang } from "@/lib/i18n";

export type StepIndex = 1 | 2 | 3;

interface StepperProps {
  currentStep: StepIndex;
}

export function Stepper({ currentStep }: StepperProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  const steps: Array<{ step: StepIndex; label: string }> = [
    { step: 1, label: t.stepper.bolo },
    { step: 2, label: t.stepper.poocho },
    { step: 3, label: t.stepper.pakkiKaro },
  ];

  return (
    <nav aria-label="Visit progress" className="w-full">
      <ol className="grid grid-cols-3 gap-2">
        {steps.map((s) => {
          const isCurrent = s.step === currentStep;
          const isDone = s.step < currentStep;
          return (
            <li key={s.step} className="flex flex-col gap-1.5">
              <div
                aria-hidden="true"
                className={[
                  "h-2 rounded-full transition-colors",
                  isCurrent
                    ? "bg-primary"
                    : isDone
                    ? "bg-primary opacity-50"
                    : "bg-bg-deep",
                ].join(" ")}
              />
              <div className="px-0.5">
                <p
                  className={[
                    "text-caption leading-tight",
                    isCurrent
                      ? "font-bold text-primary-ink"
                      : isDone
                      ? "font-semibold text-ink"
                      : "font-medium text-ink-soft",
                  ].join(" ")}
                >
                  {s.step}. {s.label}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
