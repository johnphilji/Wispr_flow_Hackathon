/**
 * Core domain types for ASHA Voice Register.
 * All fields are explicitly optional – missing = missing; we never invent values.
 */

import type { RuleHit } from "./clinical/referralRules";
import type { AppLang } from "./lang";
import type { Correction as LiveCorrection, FieldEvent as LiveFieldEvent } from "./live/types";

export type InputMode =
  | "microphone"
  | "microphone_edited"
  | "typed"
  | "simulated";

export type FieldKey =
  | "woman_name"
  | "pregnancy_month"
  | "weight_kg"
  | "iron_given"
  | "hemoglobin"
  | "next_visit"
  | "blood_pressure"
  | "visit_date";

export type Status =
  | "extracted"
  | "assumed"
  | "needs_check"
  | "missing"
  | "confirmed"
  | "not_recorded";

export interface FieldMeta {
  status: Status;
  source_phrase?: string;
  proposed_iso?: string;
  note?: string;
}

export interface VisitValues {
  woman_name?: string;
  pregnancy_month?: number;
  weight_kg?: number;
  iron_given?: boolean;
  hemoglobin?: number | "not_recorded";
  next_visit?: string; // ISO YYYY-MM-DD (proposed)
  last_visit_date?: string; // ISO YYYY-MM-DD
  blood_pressure?: string;
  visit_date?: string; // ISO YYYY-MM-DD
}

export interface VisitDraft {
  transcript: string;
  input_mode: InputMode;
  lang: AppLang;
  values: VisitValues;
  meta: Record<FieldKey, FieldMeta>;
  household_id?: string;
  correction_history?: CorrectionEntry[];
  history?: LiveFieldEvent[];
  corrections?: LiveCorrection[];
}

export type FollowUpStatus = "pending" | "completed" | "not_completed";

export interface FollowUpAction {
  id: string;
  household_id: string;
  visit_id?: string;
  title: string;
  fieldRef?: FieldKey;
  closed_by_visit_id?: string;
  /** Set for auto-scheduled newborn home visits (HBNC); `hbnc_day` is days after delivery. */
  kind?: "hbnc";
  hbnc_day?: number;
  /** Asks whether the person in this referral was seen. */
  referral_id?: string;
  due_date?: string;
  due_date_raw?: string;
  date_ambiguous?: boolean;
  status: FollowUpStatus;
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface CorrectionEntry {
  field: FieldKey;
  previous_value: string | number | boolean | undefined;
  new_value: string | number | boolean | undefined;
  source: "voice" | "manual" | "self_correction";
  source_phrase?: string;
  timestamp: string;
}

export interface HouseholdProfile {
  id: string;
  name: string;
  normalized_name: string;
  village?: string;
  household_code?: string;
  address?: string;
  head_name?: string;
  vulnerability_notes?: string;
  consent_given?: boolean;
  consent_updated_at?: string;
  discreet_mode?: boolean;
  is_demo?: boolean;
  /** Delivery date (YYYY-MM-DD), entered explicitly by the worker – never inferred. */
  delivery_date?: string;
  delivery_place?: DeliveryPlace;
  created_at: string;
  updated_at: string;
}

export type ActivityModule =
  | "maternal"
  | "hbnc_hbyc"
  | "immunisation"
  | "family_planning"
  | "ncd_cbac"
  | "communicable"
  | "adolescent_social"
  | "nutrition_wash"
  | "general";

export interface MemberProfile {
  id: string;
  household_id: string;
  name: string;
  age?: number;
  sex?: "F" | "M" | "Other";
  relation?: string;
  birth_date?: string;
  programme_tags?: ActivityModule[];
  vulnerability_notes?: string;
  discreet_mode?: boolean;
  /** Added without internet: spelling still to be checked, with or without a card photo waiting. */
  check_status?: "pending_review" | "pending_photo" | "verified_id" | "verified_manual";
  checked_at?: string;
  /** The spelling before the card corrected it. */
  first_written_name?: string;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UniversalActivity {
  id: string;
  module: ActivityModule;
  subtype: string;
  household_id: string;
  member_id?: string;
  member_name?: string;
  occurred_at: string; // ISO date YYYY-MM-DD or timestamp
  location_note?: string;
  input_mode: InputMode;
  fields: Record<string, string | number | boolean | undefined>;
  notes?: string;
  previous_activity_id?: string;
  follow_up_required?: boolean;
  follow_up_date?: string;
  referral_id?: string;
  confirmed: boolean;
  private_sensitive?: boolean;
  correction_history?: {
    field: string;
    from: unknown;
    to: unknown;
    at: string;
  }[];
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export type ReferralStatus =
  | "draft"
  | "referred"
  | "visit_pending"
  | "attended"
  | "follow_up_required"
  | "closed"
  | "unable_to_contact";

export type ReferralUrgency = "routine" | "priority" | "urgent_authorised";

export interface ReferralRecord {
  id: string;
  household_id: string;
  member_id?: string;
  person_name: string;
  module: ActivityModule;
  reason: string;
  referral_date: string;
  facility: string;
  referring_worker: string;
  urgency: ReferralUrgency;
  transport_needed: boolean;
  escort_needed: boolean;
  status: ReferralStatus;
  attendance_confirmed?: boolean;
  outcome_notes?: string;
  follow_up_date?: string;
  private_sensitive?: boolean;
  /** Limits that were crossed, and the readings as the worker confirmed them (see clinical/). */
  flags?: RuleHit[];
  readings?: ReferralReading[];
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferralReading {
  key: "age" | "weeks" | "month" | "weight" | "bp" | "hb" | "temperature" | "sugar" | "edd";
  value: string;
}

export type CommunityEventKind =
  | "vhsnd"
  | "uhsnd"
  | "vhsnc"
  | "mas"
  | "jas"
  | "campaign"
  | "resource_map";

export interface CommunityActionItem {
  id: string;
  text: string;
  responsible: string;
  due_date?: string;
  done: boolean;
}

export interface CommunityEventRecord {
  id: string;
  kind: CommunityEventKind;
  title: string;
  date: string;
  location: string;
  attendance_count?: number;
  beneficiaries_reached?: string;
  notes?: string;
  issues_identified?: string[];
  action_items?: CommunityActionItem[];
  unreached_notes?: string;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export type AshaWorkKind = "diary" | "entitlement" | "incentive";
export type ClaimStatus = "draft" | "submitted" | "paid" | "verified_locally";

export interface AshaWorkEntry {
  id: string;
  kind: AshaWorkKind;
  date: string;
  title: string;
  programme?: string;
  household_id?: string;
  scheme_name?: string;
  incentive_amount_inr?: number;
  claim_status?: ClaimStatus;
  notes?: string;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export type DeliveryPlace = "institutional" | "home";

/** A single household visit record */
export interface VisitRecord {
  id: string;
  created_at: string; // ISO-8601
  updated_at: string; // ISO-8601
  input_mode: InputMode;
  lang?: AppLang;
  household_id?: string;
  correction_history?: CorrectionEntry[];
  history?: LiveFieldEvent[];
  corrections?: LiveCorrection[];
  last_visit_date?: string;

  // --- Structured values + metadata ---
  values?: VisitValues;
  meta?: Partial<Record<FieldKey, FieldMeta>>;

  // --- Household ---
  household_name?: string;       // परिवार का नाम
  village?: string;              // गाँव
  ward_number?: string;          // वार्ड / मोहल्ला

  // --- Beneficiary ---
  beneficiary_name?: string;     // लाभार्थी का नाम
  age?: number;                  // आयु (वर्ष)
  sex?: "M" | "F" | "Other";    // लिंग

  // --- Visit ---
  visit_date?: string;           // मुलाकात तारीख (YYYY-MM-DD)
  visit_date_assumed?: boolean;  // true if defaulted to today (shown as "assumed")
  purpose?: string;              // मुलाकात का उद्देश्य

  // --- Maternal health (only shown if applicable) ---
  is_pregnant?: boolean;         // गर्भवती?
  pregnancy_month?: number;      // गर्भ का महीना (1-9)

  // --- Child health (only shown if beneficiary is child) ---
  child_weight_kg?: number;      // वजन (kg)
  immunisation_given?: string;   // टीका दिया

  // --- Services ---
  services_provided?: string;    // सेवाएँ दी गईं
  referral?: string;             // रेफरल

  // --- Follow-up ---
  next_visit_date?: string;      // अगली मुलाकात (YYYY-MM-DD)
  notes?: string;                // नोट्स

  // --- Honesty metadata ---
  raw_narration?: string;        // verbatim transcript
  confirmed?: boolean;           // worker explicitly confirmed the record
}

/** An in-progress draft (before confirmation) */
export interface Draft {
  id: string;
  input_mode: InputMode;
  fields: Partial<VisitRecord>;
  raw_narration?: string;
  pending_field?: keyof VisitRecord; // which field we are asking about
  typo_check?: TypoCheck;
  /** Fields that the worker has already confirmed as correct (typo check passed) */
  typo_cleared?: Set<keyof VisitRecord>;
  created_at: string;
}

export interface TypoCheck {
  field: keyof VisitRecord;
  value: number;
  question: string; // e.g. "Vajan 18 kg – ye sahi hai? (typo check)"
}

/** Dialogue state machine states */
export type DialoguePhase =
  | "idle"
  | "listening"
  | "extracting"
  | "asking_followup"
  | "typo_check"
  | "awaiting_confirmation"
  | "confirmed"
  | "error";

export interface DialogueState {
  phase: DialoguePhase;
  draft: Draft | null;
  saved_record: VisitRecord | null;
  message: string; // message to show the worker
  error?: string;
}

/** Fields in priority order for follow-up questions */
export const REQUIRED_FIELDS: Array<keyof VisitRecord> = [
  "beneficiary_name",
  "village",
  "visit_date",
  "purpose",
];

export const OPTIONAL_FOLLOWUP_FIELDS: Array<keyof VisitRecord> = [
  "household_name",
  "age",
  "sex",
  "ward_number",
  "is_pregnant",
  "pregnancy_month",
  "child_weight_kg",
  "immunisation_given",
  "services_provided",
  "referral",
  "next_visit_date",
];

/** Human-readable prompts for each field (Hindi Roman / Hinglish) */
export const FIELD_PROMPTS: Partial<Record<keyof VisitRecord, string>> = {
  beneficiary_name: "Labhaarthi ka naam kya hai?",
  household_name: "Parivar ka naam kya hai?",
  village: "Gaon / mohalla kya hai?",
  ward_number: "Ward number kya hai?",
  age: "Labhaarthi ki umar kya hai?",
  sex: "Labhaarthi stri hain, purush hain, ya kuch aur?",
  visit_date: "Mulaakat ki taareekh kya hai?",
  purpose: "Is mulaakat ka uddeshy kya tha?",
  is_pregnant: "Kya labhaarthi garbhavati hain? (haan / nahin)",
  pregnancy_month: "Garbh ka konsa mahina chal raha hai?",
  child_weight_kg: "Bachche ka vajan kitna hai (kg mein)?",
  immunisation_given: "Kaun sa teeka diya gaya?",
  services_provided: "Kaun si sevaen di gayin?",
  referral: "Kya referral kiya gaya? Kahan?",
  next_visit_date: "Agali mulaakat ki taareekh kya rahegi?",
  notes: "Koi aur note likhna chahenge?",
};
