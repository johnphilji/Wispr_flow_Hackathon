/**
 * schemas.ts – Visit forms as data. One parser (`parse.ts`) and one screen (`/record`) read these,
 * so a new programme is a new entry here, not new code. Pregnancy keeps its own engine (`/visit`).
 *
 * Sources: newborn fields follow the HBNC home visit form (NHSRC handbook for ASHA Facilitators,
 * Annexure 1c); vaccine names follow the National Immunization Schedule. `min`/`max` catch slips of
 * the tongue or recogniser only. They are never a statement about anyone's health.
 */

import { hindiText } from "../hindiCopy";
import type { AppLang } from "../lang";
import type { ActivityModule } from "../types";

export type FormId = "newborn" | "child" | "general" | "ncd";
export type Text = { hi: string; en: string; mr: string; kn: string };
export const pick = (t: Text, lang: AppLang): string => (lang === "hinglish" ? t.hi : lang === "hi" ? hindiText(t.hi) : t[lang]);

interface BaseField {
  id: string;
  label: Text;
  /** Spoken names, in any script, separated by "|". */
  keywords: string;
}
export interface NumberField extends BaseField {
  type: "number";
  measure: "weight" | "temperature" | "days_since" | "visit_day" | "months" | "years" | "pads" | "plain";
  unit: string;
  min: number;
  max: number;
  /** Only these values exist on the form. */
  oneOf?: number[];
}
export interface BoolField extends BaseField {
  type: "bool";
  /** Words that settle the answer for this field, beyond plain yes and no. */
  yesWords?: string;
  noWords?: string;
}
export interface OtherField extends BaseField {
  type: "bp" | "vaccines_given" | "vaccines_pending" | "date";
}
export type FormField = NumberField | BoolField | OtherField;

export interface FormSchema {
  id: FormId;
  module: ActivityModule;
  subtype: string;
  label: Text;
  example: Text;
  fields: FormField[];
}

const T = (hi: string, en: string, mr: string, kn: string): Text => ({ hi, en, mr, kn });

const weight = (min: number, max: number): NumberField => ({
  id: "weight_kg", type: "number", measure: "weight", unit: "kg", min, max,
  label: T("Wajan", "Weight", "वजन", "ತೂಕ"),
  keywords: "wajan|vajan|wazan|vazan|weight|वजन|वज़न|वेट|ತೂಕ",
});
const temperature: NumberField = {
  id: "temperature_f", type: "number", measure: "temperature", unit: "°F", min: 92, max: 108,
  label: T("Taapmaan", "Temperature", "तापमान", "ತಾಪಮಾನ"),
  keywords: "taapmaan|tapman|tapmaan|taapman|temperature|temprature|temp|तापमान|टेंपरेचर|टेम्परेचर|टेम्प्रेचर|टेंप्रेचर|टेम्परचर|ತಾಪಮಾನ",
};
const fever: BoolField = {
  id: "fever", type: "bool",
  label: T("Bukhar", "Fever", "ताप", "ಜ್ವರ"),
  keywords: "bukhar|bukhaar|fever|taap|बुखार|फीवर|ताप|ಜ್ವರ",
};
const bp: OtherField = {
  id: "blood_pressure", type: "bp",
  label: T("BP", "Blood pressure", "रक्तदाब", "ರಕ್ತದೊತ್ತಡ"),
  keywords: "bp|b p|blood pressure|बीपी|बी पी|ब्लड प्रेशर|रक्तदाब|ರಕ್ತದೊತ್ತಡ|ಬಿಪಿ",
};
const nextVisit: OtherField = {
  id: "next_visit", type: "date",
  label: T("Agli visit", "Next visit", "पुढची भेट", "ಮುಂದಿನ ಭೇಟಿ"),
  keywords: "agli|agla|agle|next|अगली|अगला|अगले|नेक्स्ट|पुढची|पुढील|पुढच्या|ಮುಂದಿನ",
};

export const FORMS: FormSchema[] = [
  {
    id: "newborn", module: "hbnc_hbyc", subtype: "hbnc_visit",
    label: T("Navjat shishu (HBNC)", "Newborn visit (HBNC)", "नवजात बाळ (HBNC)", "ನವಜಾತ ಶಿಶು (HBNC)"),
    example: T(
      "Saatve din ki visit. Wajan 2 kilo 800 gram, taapmaan 98.4. Doodh theek se pi raha hai, pilapan nahi hai, naabhi mein pus nahi hai. Agli visit 7 din baad.",
      "Day 7 visit. Weight 2.8 kg, temperature 98.4. Feeding well, no yellowness, no pus in the cord. Next visit after 7 days.",
      "सातव्या दिवसाची भेट. वजन 2 किलो 800 ग्राम, तापमान 98.4. दूध नीट पितो आहे, कावीळ नाही. पुढची भेट 7 दिवसांनी.",
      "ತೂಕ 2.8 ಕೆಜಿ, ತಾಪಮಾನ 98.4. ಕಾಮಾಲೆ ಇಲ್ಲ."
    ),
    fields: [
      {
        id: "visit_day", type: "number", measure: "visit_day", unit: "", min: 1, max: 42, oneOf: [1, 3, 7, 14, 21, 28, 42],
        label: T("Visit ka din", "Visit day", "भेटीचा दिवस", "ಭೇಟಿಯ ದಿನ"), keywords: "",
      },
      weight(0.5, 8),
      temperature,
      {
        id: "feeding_well", type: "bool",
        label: T("Doodh theek se pi raha hai", "Feeding well", "दूध नीट पितो", "ಹಾಲು ಚೆನ್ನಾಗಿ ಕುಡಿಯುತ್ತಿದೆ"),
        keywords: "doodh|dudh|feeding|breastfeeding|stanpan|feed|दूध|स्तनपान|फीडिंग|ಹಾಲು",
        yesWords: "theek|thik|achhe|acche|achha|accha|well|properly|pi|pee|peeta|peeti|ठीक|अच्छे|अच्छा|पी|पीता|पीती|नीट|पितो|पिते|ಚೆನ್ನಾಗಿ",
        noWords: "kam|band|less|stopped|poorly|कम|बंद|कमी|ಕಡಿಮೆ",
      },
      {
        id: "kept_warm", type: "bool",
        label: T("Garam rakha ja raha hai", "Kept warm", "उबदार ठेवले आहे", "ಬೆಚ್ಚಗೆ ಇಡಲಾಗಿದೆ"),
        keywords: "garam|warm|lapet|lapeta|wrapped|गरम|गर्म|लपेटा|लपेट|उबदार|गुंडाळले|ಬೆಚ್ಚಗೆ",
      },
      {
        id: "limbs_limp", type: "bool",
        label: T("Haath-pair dheele", "Limbs limp", "हातपाय सैल", "ಕೈಕಾಲು ಸಡಿಲ"),
        keywords: "haath pair|hath pair|haath paer|limbs|हाथ पैर|हाथ पांव|हातपाय|हात पाय|ಕೈಕಾಲು",
        yesWords: "dheele|dhile|dheela|limp|ढीले|ढीला|सैल|ಸಡಿಲ", noWords: "theek|thik|normal|active|ठीक|नॉर्मल",
      },
      {
        id: "cry_weak", type: "bool",
        label: T("Rona kamzor", "Cry weak or stopped", "रडणे कमजोर", "ಅಳು ದುರ್ಬಲ"),
        keywords: "rona|rone|cry|crying|रोना|रोने|रडणे|रडतो|रडते|ಅಳು",
        yesWords: "kamzor|kamjor|dheema|dheemi|band|weak|stopped|कमजोर|धीमा|धीमी|बंद|ದುರ್ಬಲ",
        noWords: "theek|thik|normal|zor|jor|strong|ठीक|नॉर्मल|जोर|जोरात",
      },
      {
        id: "chest_indrawing", type: "bool",
        label: T("Chhaati dhansna", "Chest in-drawing", "छाती आत ओढणे", "ಎದೆ ಒಳಸೆಳೆತ"),
        keywords: "chhaati|chhati|chati|chest|छाती|ಎದೆ",
        yesWords: "dhans|dhas|dhansi|indrawing|drawing|धंस|धंसी|आत|ಒಳಸೆಳೆತ", noWords: "theek|thik|normal|ठीक|नॉर्मल",
      },
      {
        id: "yellow", type: "bool",
        label: T("Aankh ya twacha mein pilapan", "Yellow eyes or skin", "डोळे किंवा त्वचा पिवळी", "ಕಣ್ಣು ಅಥವಾ ಚರ್ಮ ಹಳದಿ"),
        keywords: "pilapan|peelapan|pila|peela|piliya|peeliya|yellow|yellowness|jaundice|पीलापन|पीला|पीले|पीली|पीलिया|कावीळ|पिवळी|पिवळे|ಹಳದಿ|ಕಾಮಾಲೆ",
      },
      {
        id: "cord_pus", type: "bool",
        label: T("Naabhi mein pus", "Pus at the cord", "नाळेत पू", "ಹೊಕ್ಕುಳಲ್ಲಿ ಕೀವು"),
        keywords: "naabhi|nabhi|naal|cord|navel|umbilicus|नाभि|नाभी|नाल|नाळ|नाळेत|बेंबी|ಹೊಕ್ಕುಳ|ಹೊಕ್ಕುಳಲ್ಲಿ",
        yesWords: "pus|peep|मवाद|पस|पीप|पू|ಕೀವು", noWords: "saaf|clean|dry|sookhi|sukhi|theek|साफ|सूखी|ठीक|कोरडी|स्वच्छ",
      },
      {
        id: "mother_bleeding_pads", type: "number", measure: "pads", unit: "", min: 0, max: 30,
        label: T("Maa ke pad (ek din mein)", "Mother's pads a day", "आईचे पॅड (दिवसाला)", "ತಾಯಿಯ ಪ್ಯಾಡ್ (ದಿನಕ್ಕೆ)"),
        keywords: "pads|pad|पैड|पॅड|ಪ್ಯಾಡ್",
      },
      nextVisit,
    ],
  },
  {
    id: "child", module: "immunisation", subtype: "child_checkup",
    label: T("Baccha aur teekakaran", "Child and immunisation", "बालक आणि लसीकरण", "ಮಗು ಮತ್ತು ಲಸಿಕೆ"),
    example: T(
      "Baccha 6 mahine ka hai. Wajan 6.5 kilo, taapmaan 99. BCG aur OPV lag gaya, penta 3 baaki hai. MCP card dekha hai. Agli visit 15 din baad.",
      "The child is 6 months old. Weight 6.5 kg, temperature 99. BCG and OPV given, penta 3 pending. MCP card seen. Next visit after 15 days.",
      "बाळ 6 महिन्यांचे आहे. वजन 6.5 किलो, तापमान 99. बीसीजी दिली आहे, पेंटा 3 बाकी आहे. पुढची भेट 15 दिवसांनी.",
      "ಮಗು 6 ತಿಂಗಳು. ತೂಕ 6.5 ಕೆಜಿ, ತಾಪಮಾನ 99. ಬಿಸಿಜಿ ಆಗಿದೆ, ಪೆಂಟಾ 3 ಬಾಕಿ."
    ),
    fields: [
      {
        id: "age_months", type: "number", measure: "months", unit: "", min: 0, max: 72,
        label: T("Umar (mahine)", "Age in months", "वय (महिने)", "ವಯಸ್ಸು (ತಿಂಗಳು)"), keywords: "umar|umr|age|उम्र|वय|ವಯಸ್ಸು",
      },
      weight(1, 30),
      temperature,
      {
        id: "mcp_card_seen", type: "bool",
        label: T("MCP card dekha", "MCP card seen", "MCP कार्ड पाहिले", "MCP ಕಾರ್ಡ್ ನೋಡಲಾಗಿದೆ"),
        keywords: "mcp card|mcp|card|एमसीपी कार्ड|एमसीपी|कार्ड|ಕಾರ್ಡ್", yesWords: "dekha|dekh|seen|checked|देखा|देख|पाहिले|पाहिलं|ನೋಡಿದೆ",
      },
      {
        id: "vaccines_given", type: "vaccines_given", keywords: "",
        label: T("Teeke lage (card ke anusar)", "Vaccines given (as on the card)", "दिलेल्या लसी (कार्डनुसार)", "ನೀಡಿದ ಲಸಿಕೆ (ಕಾರ್ಡ್ ಪ್ರಕಾರ)"),
      },
      {
        id: "vaccines_pending", type: "vaccines_pending", keywords: "",
        label: T("Teeke baaki (card ke anusar)", "Vaccines pending (as on the card)", "बाकी लसी (कार्डनुसार)", "ಬಾಕಿ ಲಸಿಕೆ (ಕಾರ್ಡ್ ಪ್ರಕಾರ)"),
      },
      fever,
      nextVisit,
    ],
  },
  {
    id: "general", module: "general", subtype: "illness_visit",
    label: T("Bukhar ya aam bimari", "Fever or general illness", "ताप किंवा सामान्य आजार", "ಜ್ವರ ಅಥವಾ ಸಾಮಾನ್ಯ ಕಾಯಿಲೆ"),
    example: T(
      "3 din se bukhar hai, taapmaan 101. Khansi hai, dast nahi hai, ulti nahi hai. Agli visit kal.",
      "Fever for 3 days, temperature 101. Has cough, no loose motion, no vomiting. Next visit after 2 days.",
      "3 दिवसांपासून ताप आहे, तापमान 101. खोकला आहे, जुलाब नाही, उलटी नाही. पुढची भेट 2 दिवसांनी.",
      "ಜ್ವರ ಇದೆ, ತಾಪಮಾನ 101. ಕೆಮ್ಮು ಇದೆ, ವಾಂತಿ ಇಲ್ಲ."
    ),
    fields: [
      fever,
      {
        id: "illness_days", type: "number", measure: "days_since", unit: "", min: 0, max: 90, keywords: "",
        label: T("Kitne din se", "For how many days", "किती दिवसांपासून", "ಎಷ್ಟು ದಿನದಿಂದ"),
      },
      temperature,
      { id: "cough", type: "bool", label: T("Khansi", "Cough", "खोकला", "ಕೆಮ್ಮು"), keywords: "khansi|khaansi|cough|खांसी|खासी|खोकला|ಕೆಮ್ಮು" },
      {
        id: "loose_motion", type: "bool", label: T("Dast", "Loose motion", "जुलाब", "ಭೇದಿ"),
        keywords: "dast|loose motion|loose motions|diarrhoea|diarrhea|दस्त|लूज मोशन|जुलाब|ಭೇದಿ",
      },
      { id: "vomiting", type: "bool", label: T("Ulti", "Vomiting", "उलटी", "ವಾಂತಿ"), keywords: "ulti|ultiyan|vomiting|vomit|उल्टी|उल्टियां|उलटी|ವಾಂತಿ" },
      bp,
      weight(1, 200),
      nextVisit,
    ],
  },
  {
    id: "ncd", module: "ncd_cbac", subtype: "cbac_checklist",
    label: T("BP, sugar aur 30+ (NCD)", "BP, sugar and 30+ (NCD)", "BP, शुगर आणि ३०+ (NCD)", "ಬಿಪಿ, ಶುಗರ್ ಮತ್ತು 30+ (NCD)"),
    example: T(
      "Umar 52 saal. BP 140 by 90, sugar 160, wajan 68 kilo. Tambaku khate hain, sharab nahi peete. Parivar mein sugar ki bimari hai. Agli visit 30 din baad.",
      "Age 52 years. BP 140 by 90, sugar 160, weight 68 kg. Tobacco yes, alcohol no. Family history yes. Next visit after 30 days.",
      "वय 52 वर्षे. बीपी 140 बाय 90, वजन 68 किलो. तंबाखू खातात, दारू नाही. पुढची भेट 30 दिवसांनी.",
      "ವಯಸ್ಸು 52 ವರ್ಷ. ಬಿಪಿ 140/90, ತೂಕ 68 ಕೆಜಿ. ತಂಬಾಕು ಇದೆ, ಮದ್ಯ ಇಲ್ಲ."
    ),
    fields: [
      {
        id: "age_years", type: "number", measure: "years", unit: "", min: 18, max: 110,
        label: T("Umar (saal)", "Age in years", "वय (वर्षे)", "ವಯಸ್ಸು (ವರ್ಷ)"), keywords: "umar|umr|age|उम्र|वय|ವಯಸ್ಸು",
      },
      bp,
      {
        id: "blood_sugar", type: "number", measure: "plain", unit: "mg/dL", min: 30, max: 600,
        label: T("Sugar reading", "Sugar reading", "शुगर रीडिंग", "ಸಕ್ಕರೆ ಪ್ರಮಾಣ"),
        keywords: "sugar|glucose|शुगर|ग्लूकोज|साखर|ಶುಗರ್|ಸಕ್ಕರೆ",
      },
      weight(20, 200),
      {
        id: "waist_cm", type: "number", measure: "plain", unit: "cm", min: 40, max: 180,
        label: T("Kamar", "Waist", "कंबर", "ಸೊಂಟ"), keywords: "kamar|waist|कमर|कंबर|ಸೊಂಟ",
      },
      {
        id: "tobacco_use", type: "bool", label: T("Tambaku", "Tobacco", "तंबाखू", "ತಂಬಾಕು"),
        keywords: "tambaku|tambakhu|tobacco|gutkha|gutka|bidi|beedi|cigarette|तंबाकू|तम्बाकू|गुटखा|बीड़ी|सिगरेट|तंबाखू|तम्बाखू|ತಂಬಾಕು",
        yesWords: "khate|khata|khati|peete|peeta|pite|pita|uses|खाते|खाता|खाती|पीते|पीता|खातात|खातो",
      },
      {
        id: "alcohol_use", type: "bool", label: T("Sharab", "Alcohol", "दारू", "ಮದ್ಯ"),
        keywords: "sharab|sharaab|daru|daaru|alcohol|शराब|दारू|ಮದ್ಯ",
        yesWords: "peete|peeta|peeti|pite|pita|drinks|पीते|पीता|पीती|पितात|पितो",
      },
      {
        id: "family_history_ncd", type: "bool",
        label: T("Parivar mein BP/sugar/dil ki bimari", "Family history (BP, sugar, heart)", "कुटुंबात BP/शुगर/हृदयविकार", "ಕುಟುಂಬದಲ್ಲಿ ಬಿಪಿ/ಶುಗರ್/ಹೃದ್ರೋಗ"),
        keywords: "parivar mein sugar ki bimari|parivar mein bp ki bimari|parivar mein|family history|परिवार में शुगर की बीमारी|परिवार में बीपी की बीमारी|परिवार में|फैमिली हिस्ट्री|कुटुंबात|ಕುಟುಂಬದಲ್ಲಿ",
      },
      nextVisit,
    ],
  },
];

export const getForm = (id: string | null): FormSchema | null => FORMS.find((f) => f.id === id) ?? null;

/** Names on the National Immunization Schedule. Recorded as read from the card; nothing is worked out. */
export const VACCINES: Array<{ name: string; keywords: string }> = [
  { name: "BCG", keywords: "bcg|b c g|बीसीजी|ಬಿಸಿಜಿ" },
  { name: "Hepatitis B", keywords: "hepatitis b|hepatitis|hep b|हेपेटाइटिस बी|हेपेटाइटिस|ಹೆಪಟೈಟಿಸ್" },
  { name: "fIPV", keywords: "fipv|ipv|एफआईपीवी|आईपीवी|ಐಪಿವಿ" },
  { name: "OPV", keywords: "opv|polio|ओपीवी|पोलियो|पोलिओ|ಒಪಿವಿ|ಪೋಲಿಯೊ" },
  { name: "Pentavalent", keywords: "penta|pentavalent|पेंटा|पेंटावेलेंट|पेंटावैलेंट|ಪೆಂಟಾ" },
  { name: "Rotavirus", keywords: "rota|rotavirus|rvv|रोटा|रोटावायरस|ರೋಟಾ" },
  { name: "PCV", keywords: "pcv|pneumococcal|पीसीवी|ಪಿಸಿವಿ" },
  { name: "MR", keywords: "mr|measles|rubella|khasra|एमआर|खसरा|मीजल्स|गोवर|ದಡಾರ" },
  { name: "JE", keywords: "je|japanese encephalitis|जेई" },
  { name: "DPT", keywords: "dpt|डीपीटी|ಡಿಪಿಟಿ" },
  { name: "Vitamin A", keywords: "vitamin a|vitamin|विटामिन ए|विटामिन|ವಿಟಮಿನ್ ಎ" },
];
