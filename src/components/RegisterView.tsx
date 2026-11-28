/**
 * RegisterView – traditional register-style table projection of a VisitRecord.
 * Prints cleanly via @media print stylesheet.
 */

"use client";

import React from "react";
import type { VisitRecord } from "@/lib/types";
import { toRegisterRow } from "@/lib/record";
import { InputModeTag } from "./InputModeTag";

interface RegisterViewProps {
  record: VisitRecord;
}

export function RegisterView({ record }: RegisterViewProps) {
  const row = toRegisterRow(record);

  return (
    <section
      aria-label="Register-style view"
      className="register-print-area space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[20px] font-bold text-brand-text">
            1. Register View
          </h3>
          <p className="text-[14px] text-amber-800 font-medium">
            Illustrative layout – not an official government register
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {row.isSimulated && <InputModeTag mode="simulated" size="sm" />}
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-xl border border-teal-700 bg-teal-50 px-4 py-2 min-h-[56px] text-[16px] font-semibold text-teal-900 hover:bg-teal-100 transition-colors"
          >
            🖨️ Print Register
          </button>
        </div>
      </div>

      {row.isSimulated && (
        <div className="rounded-lg bg-amber-100 border border-amber-400 px-3 py-1.5 text-[13px] font-semibold text-amber-900">
          ⚠️ Simulated input – not live voice
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-brand-border bg-white">
        <table className="w-full text-left border-collapse text-[15px]">
          <caption className="sr-only">
            Illustrative layout – not an official government register
          </caption>
          <thead>
            <tr className="bg-teal-700 text-white">
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Date
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800">
                Beneficiary
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Month of pregnancy
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Weight (kg)
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Iron tablets
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Hemoglobin
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                BP
              </th>
              <th className="px-3 py-3 font-bold border-b border-teal-800 whitespace-nowrap">
                Next visit
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-brand-text">
              <td className="px-3 py-3 border-r border-brand-border whitespace-nowrap">
                {row.date}
              </td>
              <td className="px-3 py-3 border-r border-brand-border font-semibold break-words max-w-[180px]">
                {row.beneficiary}
              </td>
              <td className="px-3 py-3 border-r border-brand-border">
                {row.pregnancyMonth}
              </td>
              <td className="px-3 py-3 border-r border-brand-border whitespace-nowrap">
                {row.weightKg}
              </td>
              <td className="px-3 py-3 border-r border-brand-border">
                {row.ironTablets}
              </td>
              <td className="px-3 py-3 border-r border-brand-border">
                {row.hemoglobin}
              </td>
              <td className="px-3 py-3 border-r border-brand-border whitespace-nowrap">
                {row.bp}
              </td>
              <td className="px-3 py-3 whitespace-nowrap">{row.nextVisit}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
