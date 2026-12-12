/**
 * integrations.ts – Where an authorised external system could be connected later.
 *
 * There is none. ASHA Saathi is not connected to RCH Portal, the National NCD Portal, ABDM or any
 * state or government ASHA system. A copy in the ASHA Saathi cloud is not a submission to anyone.
 * Nothing here contains an endpoint: those may only come from an approved onboarding.
 */

import type { SyncStatus } from "../db/schema";
import type { VisitRecord } from "../types";

export type RecordState =
  | "saved_locally"
  | "pending_cloud_sync"
  | "synced_to_asha_saathi"
  | "pending_external_submission"
  | "externally_submitted"
  | "external_submission_failed";

export interface ExternalReceipt {
  adapterId: string;
  state: "pending" | "submitted" | "failed";
  /** Reference issued by the external system; only it can make a record "submitted". */
  reference?: string;
}

export interface ExternalAdapter {
  id: string;
  name: string;
  /** Written authorisation (agreement / approval number) this adapter runs under. */
  authorisation: string;
  /** Called per record, after the person's consent and the worker's confirmation. */
  submit(record: VisitRecord, consentId: string): Promise<ExternalReceipt>;
}

const adapters: readonly ExternalAdapter[] = [];

/** Screens may offer external submission only when this is true. Today it never is. */
export function hasExternalIntegration(): boolean {
  return adapters.length > 0;
}

export function recordState(sync: SyncStatus | null, cloudOn: boolean, receipt?: ExternalReceipt): RecordState {
  if (receipt?.state === "submitted" && receipt.reference) return "externally_submitted";
  if (receipt?.state === "failed") return "external_submission_failed";
  if (receipt) return "pending_external_submission";
  if (sync === "synced") return "synced_to_asha_saathi";
  if (!cloudOn || !sync || sync === "local_only") return "saved_locally";
  return "pending_cloud_sync";
}
