/**
 * DraftReview – shows the extracted fields while in dialogue,
 * lets the worker see what has been captured so far.
 */

"use client";

import React from "react";
import type { Draft } from "@/lib/types";
import { formatDate, formatSex } from "@/lib/utils";
import { FieldRow } from "./FieldRow";

interface DraftReviewProps {
  draft: Draft;
}

export function DraftReview({ draft }: DraftReviewProps) {
  const { fields } = draft;

  return (
    <section aria-label="Captured fields so far" className="space-y-2">
      <h3 className="text-sm font-bold text-[#A1A1AA] uppercase tracking-wide px-1">
        Abhi Tak Mila / Captured So Far
      </h3>
      <div className="bg-[#131315] rounded-xl border border-brand-border px-5 divide-y divide-brand-border">
        <FieldRow
          hindiLabel="Naam"
          englishLabel="Beneficiary Name"
          value={fields.beneficiary_name}
        />
        <FieldRow hindiLabel="Gaon" englishLabel="Village" value={fields.village} />
        <FieldRow
          hindiLabel="Taareekh"
          englishLabel="Visit Date"
          value={formatDate(fields.visit_date)}
          assumed={fields.visit_date_assumed}
        />
        <FieldRow hindiLabel="Uddeshy" englishLabel="Purpose" value={fields.purpose} />
        <FieldRow hindiLabel="Aayu" englishLabel="Age" value={fields.age !== undefined ? `${fields.age} saal` : undefined} />
        <FieldRow hindiLabel="Ling" englishLabel="Sex" value={formatSex(fields.sex)} />
        {fields.is_pregnant !== undefined && (
          <FieldRow hindiLabel="Garbhavati?" englishLabel="Pregnant?" value={fields.is_pregnant} />
        )}
        {fields.is_pregnant && (
          <FieldRow
            hindiLabel="Garbh ka Mahina"
            englishLabel="Month of Pregnancy"
            value={fields.pregnancy_month !== undefined ? `${fields.pregnancy_month}` : undefined}
          />
        )}
        {fields.child_weight_kg !== undefined && (
          <FieldRow hindiLabel="Vajan" englishLabel="Weight (kg)" value={`${fields.child_weight_kg} kg`} />
        )}
        {fields.immunisation_given && (
          <FieldRow hindiLabel="Teeka" englishLabel="Immunisation" value={fields.immunisation_given} />
        )}
        {fields.services_provided && (
          <FieldRow hindiLabel="Sevaen" englishLabel="Services" value={fields.services_provided} />
        )}
      </div>
    </section>
  );
}

