/**
 * programmes.ts – Metadata, non-diagnostic checklists, configurable HBYC schedules,
 * official NHM scheme directory, and discreet privacy controls across ASHA programmes.
 *
 * Role boundary: Informational & workflow tracking only. Clinical diagnosis, vaccine
 * eligibility determination, medicine prescribing, and government submission are NEVER automated.
 */

import { addDaysISO } from "./dates";
import { hindiText } from "./hindiCopy";
import type { AppLang } from "./lang";
import type { ActivityModule } from "./types";

export interface ProgrammeDef {
  module: ActivityModule;
  label: Record<AppLang, string>;
  subtitles: Record<AppLang, string>;
  boundaryNote: Record<AppLang, string>;
  sensitiveByDefault?: boolean;
  subtypes: {
    id: string;
    label: Record<AppLang, string>;
  }[];
}

const KN_LABELS: Partial<Record<ActivityModule, string>> = {
  maternal: "ತಾಯಿ ಆರೋಗ್ಯ (ANC/PNC)",
  hbnc_hbyc: "ನವಜಾತ ಮತ್ತು ಶಿಶು (HBNC/HBYC)",
  immunisation: "ಲಸಿಕಾ ಕಾರ್ಯಕ್ರಮ (UIP)",
  family_planning: "ಕುಟುಂಬ ಯೋಜನೆ (ಗೌಪ್ಯ)",
  ncd_cbac: "ಎನ್‌ಸಿಡಿ ಮತ್ತು CBAC",
  communicable: "ಸಾಂಕ್ರಾಮಿಕ ರೋಗ (TB/ಮಲೇರಿಯಾ)",
  adolescent_social: "ಕಿಶೋರ ಮತ್ತು ಸಾಮಾಜಿಕ ಆರೋಗ್ಯ",
  nutrition_wash: "ಪೋಷಣೆ ಮತ್ತು ಸ್ವಚ್ಛತೆ",
  general: "ಸಾಮಾನ್ಯ ಕಾಯಿಲೆ",
};

interface RawProgrammeDef {
  module: ActivityModule;
  label: { hi: string; en: string; mr: string };
  subtitles: { hi: string; en: string; mr: string };
  boundaryNote: { hi: string; en: string; mr: string };
  sensitiveByDefault?: boolean;
  subtypes: { id: string; label: { hi: string; en: string; mr: string } }[];
}

function expandLangMap(
  m: { hi: string; en: string; mr: string },
  knOverride?: string
): Record<AppLang, string> {
  return {
    hi: hindiText(m.hi),
    hinglish: m.hi,
    en: m.en,
    mr: m.mr,
    kn: knOverride ?? m.en,
  };
}

export const SENSITIVE_MODULES: ReadonlySet<ActivityModule> = new Set<ActivityModule>([
  "family_planning",
  "adolescent_social",
]);

const RAW_PROGRAMMES: RawProgrammeDef[] = [
  {
    module: "maternal",
    label: { hi: "Matri Swasthya (ANC/PNC)", en: "Maternal Health (ANC/PNC)", mr: "मातृ आरोग्य (ANC/PNC)" },
    subtitles: {
      hi: "Garbhavastha, ANC, birth preparedness aur PNC",
      en: "Pregnancy registration, ANC checks, birth planning & PNC",
      mr: "गरोदरपण नोंदणी, ANC तपासणी आणि प्रसूती तयारी",
    },
    boundaryNote: {
      hi: "High-risk pehchan aur ilaj ANM/MO ke dwara hi hota hai.",
      en: "High-risk clinical classification & care remain with ANM/MO.",
      mr: "उच्च-जोखीम निदान व उपचार ANM/MO करतात.",
    },
    subtypes: [
      { id: "anc_visit", label: { hi: "ANC ghar daura", en: "ANC home visit", mr: "ANC गृहभेट" } },
      { id: "birth_prep", label: { hi: "Prasav taiyari", en: "Birth preparedness", mr: "प्रसूती तयारी" } },
      { id: "pnc_visit", label: { hi: "Prasav baad daura (PNC)", en: "Postnatal check-in (PNC)", mr: "प्रसूतीपश्चात भेट (PNC)" } },
    ],
  },
  {
    module: "hbnc_hbyc",
    label: { hi: "Navjat & Shishu (HBNC/HBYC)", en: "Newborn & Young Child", mr: "नवजात व बालक (HBNC/HBYC)" },
    subtitles: {
      hi: "HBNC din 1–42 aur HBYC mahina 3–15 daure",
      en: "HBNC Days 1–42 and HBYC Months 3–15 home visits",
      mr: "HBNC दिवस १–४२ आणि HBYC महिने ३–१५ भेटी",
    },
    boundaryNote: {
      hi: "Schedule rajya ke niyam anusar hai; danger signs milne par turant refer karein.",
      en: "Configurable schedule per NHM norms; refer promptly if danger signs appear.",
      mr: "वेळापत्रक राज्य नियमांनुसार; धोक्याची लक्षणे दिसल्यास त्वरित संदर्भ द्या.",
    },
    subtypes: [
      { id: "hbnc_visit", label: { hi: "HBNC navjat daura", en: "HBNC newborn visit", mr: "HBNC नवजात भेट" } },
      { id: "hbyc_visit", label: { hi: "HBYC shishu daura", en: "HBYC young child visit", mr: "HBYC बाल भेट" } },
      { id: "danger_referral", label: { hi: "Danger sign referral", en: "Danger-sign referral log", mr: "धोक्याचे लक्षण संदर्भ" } },
    ],
  },
  {
    module: "immunisation",
    label: { hi: "Teekakaran (Immunisation)", en: "Immunisation Support", mr: "लसीकरण सहाय्य" },
    subtitles: {
      hi: "Due list, VHSND upasthiti aur chhoote teeke ka follow-up",
      en: "Session mobilisation, MCP card reminder & missed-dose follow-up",
      mr: "सत्र उपस्थिती, MCP कार्ड आठवण व राहिलेला डोस पाठपुरावा",
    },
    boundaryNote: {
      hi: "Teeke ki yogyata aur aakhri nirnay ANM aur MCP card / U-WIN par nirbhar hai.",
      en: "Does not determine official vaccine eligibility or replace MCP card / U-WIN.",
      mr: "लसीची पात्रता व अधिकृत नोंद ANM व MCP कार्ड / U-WIN नुसार राहते.",
    },
    subtypes: [
      { id: "child_checkup", label: { hi: "Baccha aur teekakaran visit", en: "Child and immunisation visit", mr: "बालक व लसीकरण भेट" } },
      { id: "due_reminder", label: { hi: "Due dose mobilization", en: "Due-dose mobilisation", mr: "लसीकरण बोलावणे" } },
      { id: "session_attended", label: { hi: "Session upasthiti", en: "VHSND session attended", mr: "सत्रास उपस्थिती" } },
      { id: "missed_followup", label: { hi: "Chhoota teeka follow-up", en: "Missed-dose follow-up", mr: "राहिला डोस पाठपुरावा" } },
    ],
  },
  {
    module: "family_planning",
    label: { hi: "Parivar Niyojan", en: "Family Planning & RH", mr: "कुटुंब नियोजन" },
    subtitles: {
      hi: "Eligible couple salah, samagri aur gopniya referral",
      en: "Eligible couple counselling, supply & discreet referral logs",
      mr: "पात्र जोडपे समुपदेशन, साहित्य व गोपनीय संदर्भ",
    },
    boundaryNote: {
      hi: "Gopniya record — public notifications me details nahi dikhti. Clinical seva HWC/facility par.",
      en: "Discreet record — masked in summaries. IUCD/sterilisation clinical care at facility.",
      mr: "गोपनीय नोंद — सार्वजनिक सूचनांमध्ये तपशील लपवला जातो.",
    },
    sensitiveByDefault: true,
    subtypes: [
      { id: "couple_counselling", label: { hi: "Birth-spacing salah", en: "Spacing counselling", mr: "दोन मुलांमधील अंतर समुपदेशन" } },
      { id: "supply_delivery", label: { hi: "Samagri vitaran", en: "Contraceptive supply", mr: "साहित्य वितरण" } },
      { id: "iucd_sterilisation", label: { hi: "IUCD / Sterilisation referral", en: "IUCD / Sterilisation referral", mr: "IUCD / शस्त्रक्रिया संदर्भ" } },
      { id: "rti_sti", label: { hi: "RTI/STI jagrukta & referral", en: "RTI/STI awareness & referral", mr: "RTI/STI जनजागृती व संदर्भ" } },
    ],
  },
  {
    module: "ncd_cbac",
    label: { hi: "NCD & CBAC (30+ Screening)", en: "NCDs, CBAC & Elderly Care", mr: "असंसर्गजन्य रोग व CBAC" },
    subtitles: {
      hi: "CBAC form, BP/sugar follow-up, cancer screening referral, bujurg sahayata",
      en: "CBAC checklist, HTN/DM adherence, oral/breast/cervical referral & elderly care",
      mr: "CBAC फॉर्म, BP/मधुमेह पाठपुरावा, कर्करोग तपासणी संदर्भ व ज्येष्ठ सेवा",
    },
    boundaryNote: {
      hi: "CBAC sirf screening mobilisation checklist hai; diagnosis/dawai CHO ya MO karte hain.",
      en: "CBAC assists HWC mobilisation only; clinical screening & diagnosis stay with CHO/MO.",
      mr: "CBAC केवळ तपासणी संदर्भासाठी; निदान व औषधे CHO/MO देतात.",
    },
    subtypes: [
      { id: "cbac_checklist", label: { hi: "CBAC checklist (30+)", en: "CBAC checklist (30+)", mr: "CBAC तपासणी यादी (३०+)" } },
      { id: "htn_dm_followup", label: { hi: "BP / Sugar follow-up", en: "HTN / Diabetes follow-up", mr: "BP / मधुमेह पाठपुरावा" } },
      { id: "cancer_referral", label: { hi: "Oral/Breast/Cervical referral", en: "Cancer screening referral", mr: "कर्करोग तपासणी संदर्भ" } },
      { id: "elderly_palliative", label: { hi: "Bujurg & palliative daura", en: "Elderly / palliative visit", mr: "ज्येष्ठ / पॅलिएटिव्ह भेट" } },
    ],
  },
  {
    module: "communicable",
    label: { hi: "Sankramak Rog (TB / Malaria / Leprosy)", en: "Communicable Diseases", mr: "संसर्गजन्य आजार" },
    subtitles: {
      hi: "TB DOTS support, Malaria/LLIN, Leprosy samadhan & outbreak alert",
      en: "TB adherence, Malaria source reduction/referral, Leprosy MDT & outbreak alerts",
      mr: "TB DOTS पाठपुरावा, मलेरिया, कुष्ठरोग संदर्भ व साथरोग सूचना",
    },
    boundaryNote: {
      hi: "Koi diagnosis ya dawai mat batayein — sankat/lakshan milne par PHC/HWC refer karein.",
      en: "No clinical diagnosis or dosage advice — refer suspected cases promptly to PHC/HWC.",
      mr: "निदान किंवा औषध सल्ला देऊ नका — संशयित रुग्ण PHC/HWC ला पाठवा.",
    },
    subtypes: [
      { id: "tb_support", label: { hi: "TB / DOTS adherence", en: "TB referral / adherence", mr: "TB संदर्भ / उपचार पाठपुरावा" } },
      { id: "malaria_vector", label: { hi: "Malaria / Machhar rokh-tham", en: "Malaria / Vector awareness", mr: "मलेरिया / कीटकजन्य नियंत्रण" } },
      { id: "leprosy_mdt", label: { hi: "Leprosy patch / MDT follow-up", en: "Leprosy awareness / MDT", mr: "कुष्ठरोग जनजागृती / MDT" } },
      { id: "outbreak_note", label: { hi: "Outbreak suchna", en: "Community outbreak alert", mr: "साथरोग सूचना" } },
    ],
  },
  {
    module: "adolescent_social",
    label: { hi: "Kishor, Mansik & Samajik Suraksha", en: "Adolescent, Mental & Safe Support", mr: "किशोर, मानसिक व सुरक्षित आधार" },
    subtitles: {
      hi: "RKSK/WIFS, menstrual hygiene, mental health, nasha-mukti & GBV safe referral",
      en: "RKSK/WIFS, menstrual hygiene, MNS/substance referral & discreet GBV safety support",
      mr: "RKSK/WIFS, मासिक पाळी स्वच्छता, मानसिक आरोग्य व गोपनीय मदत",
    },
    boundaryNote: {
      hi: "Gopniyata sarvopari hai — private details badges/notifications me nahi dikhengi.",
      en: "Privacy-first & consent-led — sensitive details are masked from summaries & notifications.",
      mr: "गोपनीयता व संमती महत्त्वाची — संवेदनशील माहिती सूचनांमध्ये लपवली जाते.",
    },
    sensitiveByDefault: true,
    subtypes: [
      { id: "rksk_mhs", label: { hi: "RKSK / Menstrual hygiene / WIFS", en: "RKSK / Hygiene / WIFS", mr: "RKSK / स्वच्छता / WIFS" } },
      { id: "mns_substance", label: { hi: "Mansik swasthya / Nasha referral", en: "Mental health / Substance referral", mr: "मानसिक आरोग्य / व्यसनमुक्ती संदर्भ" } },
      { id: "gbv_safe_referral", label: { hi: "Surakshit sahayata (GBV / OSC)", en: "Safe support / OSC referral", mr: "सुरक्षित आधार / OSC संदर्भ" } },
      { id: "disability_barrier", label: { hi: "Divyang & barrier sahayata", en: "Disability / access support", mr: "दिव्यांग व सहाय्य नोंद" } },
    ],
  },
  {
    module: "nutrition_wash",
    label: { hi: "Poshan, Growth & WASH", en: "Nutrition, Growth & WASH", mr: "पोषण, वाढ व स्वच्छता" },
    subtitles: {
      hi: "Stanpan salah, upri aahar, AWW growth follow-up & safai",
      en: "Breastfeeding, complementary feeding, AWW growth referral & sanitation",
      mr: "स्तनपान, पूरक आहार, AWW वाढ पाठपुरावा व स्वच्छता",
    },
    boundaryNote: {
      hi: "Poshan vargikaran (SAM/MAM) AWW/ANM/MO dwara hi hota hai.",
      en: "Growth/malnutrition classification remains with AWW/ANM/MO.",
      mr: "कुपोषण वर्गीकरण AWW/ANM/MO करतात.",
    },
    subtypes: [
      { id: "feeding_counselling", label: { hi: "Stanpan & upri aahar salah", en: "Feeding counselling", mr: "स्तनपान व पूरक आहार समुपदेशन" } },
      { id: "growth_referral", label: { hi: "AWW growth concern referral", en: "Growth concern referral", mr: "वाढ चिंता संदर्भ" } },
      { id: "wash_hygiene", label: { hi: "Paani & safai (WASH)", en: "Safe water & WASH awareness", mr: "पाणी व स्वच्छता जनजागृती" } },
    ],
  },
  {
    module: "general",
    label: { hi: "Aam bimari", en: "General illness", mr: "सामान्य आजार" },
    subtitles: {
      hi: "Bukhar, khansi, dast aur ulti – jo bataya gaya wahi likha jata hai",
      en: "Fever, cough, loose motion and vomiting, recorded as reported",
      mr: "ताप, खोकला, जुलाब आणि उलटी – जसे सांगितले तसे नोंदवले जाते",
    },
    boundaryNote: {
      hi: "App koi bimari ya dawai nahi batata. Faisla ANM/CHO/MO ka hai.",
      en: "The app names no illness and no medicine. That stays with ANM/CHO/MO.",
      mr: "ॲप आजार किंवा औषध सांगत नाही. निर्णय ANM/CHO/MO घेतात.",
    },
    subtypes: [{ id: "illness_visit", label: { hi: "Bimari ki visit", en: "Illness visit", mr: "आजार भेट" } }],
  },
];

export const PROGRAMMES: ProgrammeDef[] = RAW_PROGRAMMES.map((p) => ({
  ...p,
  label: expandLangMap(p.label, KN_LABELS[p.module]),
  subtitles: expandLangMap(p.subtitles),
  boundaryNote: expandLangMap(p.boundaryNote),
  subtypes: p.subtypes.map((s) => ({
    id: s.id,
    label: expandLangMap(s.label),
  })),
}));

export const CBAC_CHECKLIST_ITEMS = [
  { id: "age_over_30", label: "Age 30 years or above (mobilise for HWC screening)" },
  { id: "tobacco_use", label: "Tobacco / gutkha / smoking habit noted" },
  { id: "alcohol_use", label: "Regular alcohol consumption noted" },
  { id: "physical_inactivity", label: "Low daily physical activity noted" },
  { id: "family_history_ncd", label: "Family history of high BP, diabetes, or heart illness" },
  { id: "warning_symptom", label: "Any symptom flagged for CHO/MO evaluation (breathlessness, persistent cough >2w, ulcer, lump, bleeding)" },
] as const;

export const HBYC_MONTH_OFFSETS = [3, 6, 9, 12, 15] as const;

export function buildHbycSchedule(deliveryDateIso: string): { month: number; due_date: string }[] {
  return HBYC_MONTH_OFFSETS.map((month) => ({
    month,
    due_date: addDaysISO(deliveryDateIso, month * 30),
  }));
}

/** Informational UIP reminder anchors (NOT eligibility rules — verify against MCP card / U-WIN). */
export const UIP_REFERENCE_MILESTONES = [
  "At birth (per MCP card)",
  "6 weeks / 10 weeks / 14 weeks",
  "9–12 months",
  "16–24 months",
  "5–6 years / 10 / 16 years",
] as const;

export const SCHEME_DIRECTORY = [
  {
    id: "jsy",
    name: "Janani Suraksha Yojana (JSY)",
    summary: "Institutional delivery encouragement & maternal cash assistance per state category.",
    source: "NHM Maternal Health Guidelines",
  },
  {
    id: "jssk",
    name: "Janani Shishu Suraksha Karyakram (JSSK)",
    summary: "Entitlement information: zero-expense delivery, diagnostics, diet & referral transport in public facilities.",
    source: "NHM JSSK Operational Guidelines",
  },
  {
    id: "pmsma",
    name: "Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA)",
    summary: "Antenatal check-up campaign on the 9th of every month (and extended days) by medical officers.",
    source: "MoHFW PMSMA Guidelines",
  },
  {
    id: "nikshay",
    name: "Nikshay Poshan Yojana (NTEP)",
    summary: "Nutritional support awareness for notified TB patients; facility links bank/Nikshay enrolment.",
    source: "NTEP / MoHFW Guidelines",
  },
  {
    id: "abpmjay",
    name: "Ayushman Bharat – PM-JAY",
    summary: "Hospitalisation coverage awareness; eligibility verified at CSC/AAM/empaneled hospital.",
    source: "NHA / AB-PMJAY",
  },
] as const;

export function getProgrammeDef(mod: ActivityModule): ProgrammeDef {
  return PROGRAMMES.find((p) => p.module === mod) ?? PROGRAMMES[0];
}

export function maskIfSensitive(text: string, isPrivate?: boolean, revealPrivate = false): string {
  if (!isPrivate || revealPrivate) return text;
  return "Confidential support visit";
}
