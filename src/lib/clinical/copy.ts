/**
 * copy.ts – Words for referral alerts, the referral slip, "who first" and offline mode.
 * Never a diagnosis: each line says what was measured or said, and who decides.
 */

import { langPick, type AppLang } from "../lang";
import type { ReferralReading } from "../types";
import { RULES, SOURCES, type ReferralLevel, type RuleHit, type RuleId } from "./referralRules";

type Text = { hi: string; en: string; mr: string; kn: string };
const T = (hi: string, en: string, mr: string, kn: string): Text => ({ hi, en, mr, kn });

const REASONS: Record<RuleId, Text> = {
  sign_bleeding: T("Khoon aana", "Bleeding", "रक्तस्राव", "ರಕ್ತಸ್ರಾವ"),
  sign_no_movement: T("Baccha hil nahi raha", "Baby not moving", "बाळाची हालचाल नाही", "ಮಗುವಿನ ಚಲನೆ ಇಲ್ಲ"),
  sign_abdominal_pain: T("Pet mein dard", "Abdominal pain", "पोटात दुखणे", "ಹೊಟ್ಟೆ ನೋವು"),
  sign_blurred_vision: T("Dhundhla dikhna", "Blurred vision", "अंधुक दिसणे", "ಮಸುಕಾದ ದೃಷ್ಟಿ"),
  sign_swelling: T("Soojan", "Swelling", "सूज", "ಊತ"),
  sign_fits: T("Jhatke", "Fits", "झटके", "ಅಪಸ್ಮಾರ"),
  sign_headache: T("Sir dard", "Headache", "डोकेदुखी", "ತಲೆನೋವು"),
  sign_dizziness: T("Chakkar", "Dizziness", "चक्कर", "ತಲೆಸುತ್ತು"),
  sign_fever: T("Bukhar", "Fever", "ताप", "ಜ್ವರ"),
  high_bp: T("BP 140/90 ya zyada", "BP 140/90 or above", "बीपी 140/90 किंवा जास्त", "ಬಿಪಿ 140/90 ಅಥವಾ ಹೆಚ್ಚು"),
  severe_anaemia: T("Hemoglobin 7 se kam", "Hemoglobin below 7", "हिमोग्लोबिन 7 पेक्षा कमी", "ಹಿಮೋಗ್ಲೋಬಿನ್ 7 ಕ್ಕಿಂತ ಕಡಿಮೆ"),
  anaemia: T("Hemoglobin 11 se kam", "Hemoglobin below 11", "हिमोग्लोबिन 11 पेक्षा कमी", "ಹಿಮೋಗ್ಲೋಬಿನ್ 11 ಕ್ಕಿಂತ ಕಡಿಮೆ"),
  age_under_19: T("Umar 19 se kam", "Age below 19", "वय 19 पेक्षा कमी", "ವಯಸ್ಸು 19 ಕ್ಕಿಂತ ಕಡಿಮೆ"),
  age_over_40: T("Umar 40 se zyada", "Age above 40", "वय 40 पेक्षा जास्त", "ವಯಸ್ಸು 40 ಕ್ಕಿಂತ ಹೆಚ್ಚು"),
  newborn_very_low_weight: T("Bacche ka wajan 1.8 kilo se kam", "Baby's weight below 1.8 kg", "बाळाचे वजन 1.8 किलोपेक्षा कमी", "ಮಗುವಿನ ತೂಕ 1.8 ಕೆಜಿಗಿಂತ ಕಡಿಮೆ"),
  newborn_low_weight: T("Bacche ka wajan 2.5 kilo se kam", "Baby's weight below 2.5 kg", "बाळाचे वजन 2.5 किलोपेक्षा कमी", "ಮಗುವಿನ ತೂಕ 2.5 ಕೆಜಿಗಿಂತ ಕಡಿಮೆ"),
  newborn_fever: T("Bacche ka taapmaan 99 se zyada", "Baby's temperature above 99", "बाळाचे तापमान 99 पेक्षा जास्त", "ಮಗುವಿನ ತಾಪಮಾನ 99 ಕ್ಕಿಂತ ಹೆಚ್ಚು"),
  newborn_cold: T("Bacche ka taapmaan 95.9 se kam", "Baby's temperature below 95.9", "बाळाचे तापमान 95.9 पेक्षा कमी", "ಮಗುವಿನ ತಾಪಮಾನ 95.9 ಕ್ಕಿಂತ ಕಡಿಮೆ"),
  newborn_feeding: T("Baccha theek se doodh nahi pi raha", "Baby not feeding well", "बाळ नीट दूध पीत नाही", "ಮಗು ಸರಿಯಾಗಿ ಹಾಲು ಕುಡಿಯುತ್ತಿಲ್ಲ"),
  newborn_limp: T("Haath pair dheele", "Arms and legs limp", "हात पाय सैल", "ಕೈಕಾಲು ಸಡಿಲ"),
  newborn_weak_cry: T("Rona kamzor", "Weak cry", "रडणे कमजोर", "ದುರ್ಬಲ ಅಳು"),
  newborn_chest: T("Saans lete samay chhaati dhansna", "Chest drawing in", "श्वास घेताना छाती आत जाणे", "ಉಸಿರಾಡುವಾಗ ಎದೆ ಒಳಗೆ ಹೋಗುವುದು"),
  newborn_cord: T("Naabhi mein pus", "Pus at the cord", "नाळेत पू", "ಹೊಕ್ಕುಳಲ್ಲಿ ಕೀವು"),
  newborn_yellow: T("Aankh ya twacha peeli", "Yellow eyes or skin", "डोळे किंवा त्वचा पिवळी", "ಕಣ್ಣು ಅಥವಾ ಚರ್ಮ ಹಳದಿ"),
  mother_heavy_bleeding: T("Maa ko din mein 5 se zyada pad", "Mother: more than 5 pads a day", "आईला दिवसात 5 पेक्षा जास्त पॅड", "ತಾಯಿಗೆ ದಿನಕ್ಕೆ 5 ಕ್ಕಿಂತ ಹೆಚ್ಚು ಪ್ಯಾಡ್"),
  adult_high_bp: T("BP 140/90 ya zyada", "BP 140/90 or above", "बीपी 140/90 किंवा जास्त", "ಬಿಪಿ 140/90 ಅಥವಾ ಹೆಚ್ಚು"),
  high_sugar: T("Blood sugar 140 se zyada", "Blood sugar above 140", "रक्तातील साखर 140 पेक्षा जास्त", "ರಕ್ತದ ಸಕ್ಕರೆ 140 ಕ್ಕಿಂತ ಹೆಚ್ಚು"),
};

const LEVEL: Record<ReferralLevel, Text> = {
  refer_now: T("Abhi refer karein", "Refer now", "आत्ताच रेफर करा", "ಈಗಲೇ ರೆಫರ್ ಮಾಡಿ"),
  refer: T("ANM ya PHC ko dikhayein", "Show to ANM or PHC", "ANM किंवा PHC ला दाखवा", "ANM ಅಥವಾ PHC ಗೆ ತೋರಿಸಿ"),
  watch: T("ANM ko batayein", "Tell the ANM", "ANM ला सांगा", "ANM ಗೆ ತಿಳಿಸಿ"),
};

const FIELDS: Record<ReferralReading["key"], Text> = {
  age: T("Umar", "Age", "वय", "ವಯಸ್ಸು"),
  weeks: T("Garbh ke hafte", "Weeks of pregnancy", "गर्भाचे आठवडे", "ಗರ್ಭದ ವಾರಗಳು"),
  month: T("Garbh ka mahina", "Month of pregnancy", "गर्भाचा महिना", "ಗರ್ಭದ ತಿಂಗಳು"),
  weight: T("Wajan", "Weight", "वजन", "ತೂಕ"),
  bp: T("Blood pressure", "Blood pressure", "रक्तदाब", "ರಕ್ತದೊತ್ತಡ"),
  hb: T("Hemoglobin", "Hemoglobin", "हिमोग्लोबिन", "ಹಿಮೋಗ್ಲೋಬಿನ್"),
  temperature: T("Taapmaan", "Temperature", "तापमान", "ತಾಪಮಾನ"),
  sugar: T("Blood sugar", "Blood sugar", "रक्तातील साखर", "ರಕ್ತದ ಸಕ್ಕರೆ"),
  edd: T("Delivery ki andaza tareekh", "Expected delivery (approx.)", "प्रसूतीची अंदाजे तारीख", "ಅಂದಾಜು ಹೆರಿಗೆ ದಿನಾಂಕ"),
};

const LINES = {
  why: T("Kyon", "Why", "का", "ಏಕೆ"),
  source: T("Kahan likha hai", "Where this comes from", "हे कुठे लिहिले आहे", "ಇದು ಎಲ್ಲಿದೆ"),
  page: T("page", "page", "पान", "ಪುಟ"),
  decides: T("Ye bimari ka naam nahi hai. ANM ya doctor tay karenge.", "This is not a diagnosis. The ANM or doctor decides.", "हे निदान नाही. ANM किंवा डॉक्टर ठरवतील.", "ಇದು ರೋಗನಿರ್ಣಯವಲ್ಲ. ANM ಅಥವಾ ವೈದ್ಯರು ನಿರ್ಧರಿಸುತ್ತಾರೆ."),
  makeSlip: T("Referral banayein", "Make referral", "रेफरल बनवा", "ರೆಫರಲ್ ಮಾಡಿ"),
  seeSlip: T("Referral slip dekhein", "Open referral slip", "रेफरल स्लिप पहा", "ರೆಫರಲ್ ಸ್ಲಿಪ್ ನೋಡಿ"),
  made: T("Referral ban gaya", "Referral made", "रेफरल बनला", "ರೆಫರಲ್ ಆಗಿದೆ"),
  needHousehold: T("Pehle ghar chunein", "Choose the household first", "आधी घर निवडा", "ಮೊದಲು ಮನೆ ಆಯ್ಕೆಮಾಡಿ"),
  sheetTitle: T("Referral jaanch lein", "Check the referral", "रेफरल तपासा", "ರೆಫರಲ್ ಪರಿಶೀಲಿಸಿ"),
  facility: T("Kahan bhej rahi hain", "Sending to", "कुठे पाठवत आहात", "ಎಲ್ಲಿಗೆ ಕಳುಹಿಸುತ್ತಿದ್ದೀರಿ"),
  workerName: T("Aapka naam", "Your name", "तुमचे नाव", "ನಿಮ್ಮ ಹೆಸರು"),
  workerId: T("ASHA ID", "ASHA ID", "ASHA ID", "ASHA ID"),
  transport: T("Gaadi chahiye", "Transport needed", "गाडी हवी", "ವಾಹನ ಬೇಕು"),
  escort: T("Saath jaana hai", "Someone should go along", "सोबत जायचे आहे", "ಜೊತೆಗೆ ಹೋಗಬೇಕು"),
  save: T("Save karein", "Save referral", "सेव्ह करा", "ಉಳಿಸಿ"),
  failed: T("Save nahi hua. Phir koshish karein.", "Not saved. Please try again.", "सेव्ह झाले नाही. पुन्हा प्रयत्न करा.", "ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."),
  followUp: T("Referral: pahunchi ya nahi, poochein", "Referral: ask if she was seen", "रेफरल: पोहोचली का, विचारा", "ರೆಫರಲ್: ತಲುಪಿದರೇ ಎಂದು ಕೇಳಿ"),
  slipTitle: T("Referral slip", "Referral slip", "रेफरल स्लिप", "ರೆಫರಲ್ ಸ್ಲಿಪ್"),
  slipNote: T("ASHA Saathi app se bani. Sarkari form nahi hai.", "Made with the ASHA Saathi app. Not a government form.", "ASHA Saathi अॅपने बनवली. सरकारी फॉर्म नाही.", "ASHA Saathi ಆ್ಯಪ್‌ನಿಂದ ಮಾಡಿದ್ದು. ಸರ್ಕಾರಿ ಫಾರ್ಮ್ ಅಲ್ಲ."),
  person: T("Naam", "Name", "नाव", "ಹೆಸರು"),
  household: T("Ghar ka number", "Household no.", "घर क्रमांक", "ಮನೆ ಸಂಖ್ಯೆ"),
  village: T("Gaon", "Village", "गाव", "ಗ್ರಾಮ"),
  date: T("Tareekh aur samay", "Date and time", "तारीख आणि वेळ", "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ"),
  readings: T("Visit mein likha gaya", "Recorded at the visit", "भेटीत नोंदवलेले", "ಭೇಟಿಯಲ್ಲಿ ದಾಖಲಾದದ್ದು"),
  reasons: T("Bhejne ki wajah", "Reason for sending", "पाठवण्याचे कारण", "ಕಳುಹಿಸಲು ಕಾರಣ"),
  sign: T("Sign", "Signature", "सही", "ಸಹಿ"),
  receivedBy: T("Aspatal mein kisne dekha", "Seen at facility by", "रुग्णालयात कोणी पाहिले", "ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ನೋಡಿದವರು"),
  ambulance: T("Ambulance: 108 ya 102, jahan seva ho", "Ambulance: 108 or 102, where available", "रुग्णवाहिका: 108 किंवा 102, जिथे सेवा आहे", "ಆಂಬ್ಯುಲೆನ್ಸ್: 108 ಅಥವಾ 102, ಲಭ್ಯವಿರುವಲ್ಲಿ"),
  print: T("Print", "Print", "प्रिंट", "ಮುದ್ರಿಸಿ"),
  share: T("Bhejein", "Share", "पाठवा", "ಹಂಚಿ"),
  shareNote: T("Isme sehat ki jaankari hai. Sirf ANM ya aspatal ko bhejein.", "This has health details. Share only with the ANM or the facility.", "यात आरोग्याची माहिती आहे. फक्त ANM किंवा रुग्णालयाला पाठवा.", "ಇದರಲ್ಲಿ ಆರೋಗ್ಯ ಮಾಹಿತಿ ಇದೆ. ANM ಅಥವಾ ಆಸ್ಪತ್ರೆಗೆ ಮಾತ್ರ ಕಳುಹಿಸಿ."),
  copied: T("Copy ho gaya", "Copied", "कॉपी झाले", "ನಕಲಾಗಿದೆ"),
  continueVisit: T("Visit jaari rakhein", "Continue the visit", "भेट सुरू ठेवा", "ಭೇಟಿ ಮುಂದುವರಿಸಿ"),
  notFound: T("Ye referral is phone par nahi mila.", "This referral is not on this phone.", "हा रेफरल या फोनवर नाही.", "ಈ ರೆಫರಲ್ ಈ ಫೋನ್‌ನಲ್ಲಿ ಇಲ್ಲ."),
  demo: T("Demo data, asli marij nahi", "Demo data, not a real patient", "डेमो डेटा, खरा रुग्ण नाही", "ಡೆಮೊ ಡೇಟಾ, ನಿಜವಾದ ರೋಗಿ ಅಲ್ಲ"),
  first: T("Pehle yahan jayein", "Go here first", "आधी इथे जा", "ಮೊದಲು ಇಲ್ಲಿಗೆ ಹೋಗಿ"),
  noneFirst: T("Abhi koi ghar referral ki limit se upar nahi hai.", "No household is past a referral limit right now.", "सध्या कोणतेही घर रेफरल मर्यादेपुढे नाही.", "ಈಗ ಯಾವ ಮನೆಯೂ ರೆಫರಲ್ ಮಿತಿ ದಾಟಿಲ್ಲ."),
  notReferred: T("Referral abhi nahi bana", "No referral yet", "रेफरल अजून नाही", "ರೆಫರಲ್ ಇನ್ನೂ ಆಗಿಲ್ಲ"),
  notSeen: T("Referral bana, dikhaya ya nahi pata nahi", "Referred, not confirmed as seen", "रेफरल बनला, दाखवले की नाही माहीत नाही", "ರೆಫರ್ ಆಗಿದೆ, ನೋಡಿದ್ದು ಖಚಿತವಿಲ್ಲ"),
  villageOn: T("Gaon offline mode chalu", "Village offline mode is on", "गाव ऑफलाइन मोड सुरू", "ಗ್ರಾಮ ಆಫ್‌ಲೈನ್ ಮೋಡ್ ಆನ್"),
  villageOff: T("Gaon offline mode", "Village offline mode", "गाव ऑफलाइन मोड", "ಗ್ರಾಮ ಆಫ್‌ಲೈನ್ ಮೋಡ್"),
  villageIsOff: T("Offline mode band hai", "Offline mode is off", "ऑफलाइन मोड बंद आहे", "ಆಫ್‌ಲೈನ್ ಮೋಡ್ ಆಫ್ ಆಗಿದೆ"),
  villageHint: T("Aawaz aur record isi phone par rehte hain. Cloud sync ruka rehta hai.", "Voice and records stay on this phone. Cloud sync is paused.", "आवाज आणि नोंदी याच फोनवर राहतात. क्लाउड सिंक थांबलेले असते.", "ಧ್ವನಿ ಮತ್ತು ದಾಖಲೆಗಳು ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತವೆ. ಕ್ಲೌಡ್ ಸಿಂಕ್ ನಿಂತಿರುತ್ತದೆ."),
  villageNoModel: T("Is bhasha ki offline aawaz abhi download nahi hai. Likhkar kaam chalega.", "Offline voice for this language is not downloaded yet. Typing works.", "या भाषेचा ऑफलाइन आवाज अजून डाउनलोड नाही. लिहून काम चालेल.", "ಈ ಭಾಷೆಯ ಆಫ್‌ಲೈನ್ ಧ್ವನಿ ಇನ್ನೂ ಡೌನ್‌ಲೋಡ್ ಆಗಿಲ್ಲ. ಟೈಪ್ ಮಾಡಬಹುದು."),
  villageGet: T("Offline aawaz lein", "Get offline voice", "ऑफलाइन आवाज घ्या", "ಆಫ್‌ಲೈನ್ ಧ್ವನಿ ಪಡೆಯಿರಿ"),
  onlyHere: T("Sirf is phone par", "On this phone only", "फक्त या फोनवर", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ"),
  registerTitle: T("Garbhvati register", "Pregnancy register", "गर्भवती नोंदवही", "ಗರ್ಭಿಣಿ ನೋಂದಣಿ"),
  registerNote: T(
    "Register mein haath se likhne ke liye. RCH ya ANMOL se juda nahi hai.",
    "For copying into the register by hand. Not connected to RCH or ANMOL.",
    "नोंदवहीत हाताने लिहिण्यासाठी. RCH किंवा ANMOL शी जोडलेले नाही.",
    "ರಿಜಿಸ್ಟರ್‌ಗೆ ಕೈಯಿಂದ ಬರೆಯಲು. RCH ಅಥವಾ ANMOL ಗೆ ಸಂಪರ್ಕ ಇಲ್ಲ."
  ),
  csv: T("CSV file lein", "Download CSV", "CSV फाइल घ्या", "CSV ಡೌನ್‌ಲೋಡ್"),
  noVisits: T("Abhi koi visit nahi", "No visits yet", "अजून भेट नाही", "ಇನ್ನೂ ಭೇಟಿ ಇಲ್ಲ"),
  iron: T("Iron", "Iron", "लोह", "ಕಬ್ಬಿಣ"),
  nextVisit: T("Agli visit", "Next visit", "पुढची भेट", "ಮುಂದಿನ ಭೇಟಿ"),
  approx: T("andaza", "approx.", "अंदाजे", "ಅಂದಾಜು"),
} satisfies Record<string, Text>;

export type SafetyCopy = Record<keyof typeof LINES, string>;

const pick = (t: Text, lang: AppLang) => langPick(t, lang);

export function safetyCopy(lang: AppLang): SafetyCopy {
  return Object.fromEntries(Object.entries(LINES).map(([k, v]) => [k, pick(v, lang)])) as SafetyCopy;
}

export const reasonLabel = (id: RuleId, lang: AppLang) => pick(REASONS[id], lang);
export const levelLabel = (level: ReferralLevel, lang: AppLang) => pick(LEVEL[level], lang);
export const readingLabel = (key: ReferralReading["key"], lang: AppLang) => pick(FIELDS[key], lang);

export function sourceLine(id: RuleId, lang: AppLang): string {
  const { source, page } = RULES[id];
  return `${SOURCES[source].book}, ${pick(LINES.page, lang)} ${page}`;
}

const isNumber = (evidence: string) => /^\d/.test(evidence);

/** "Hemoglobin below 7 (6.8 g/dL)", or the sign by name. */
export const reasonText = (h: RuleHit, lang: AppLang): string =>
  isNumber(h.evidence) ? `${reasonLabel(h.id, lang)} (${h.evidence})` : reasonLabel(h.id, lang);

/** Short enough to listen to: "Blurred vision, BP 148/96, Hemoglobin 6.8". At most three. */
export function spokenReasons(hits: RuleHit[], lang: AppLang): string {
  const main = hits.some((h) => h.level !== "watch") ? hits.filter((h) => h.level !== "watch") : hits;
  return main
    .slice(0, 3)
    .map((h) => {
      const value = h.evidence.replace(/\s*(?:g\/dL|mg\/dL)/, "");
      if (h.id === "high_bp" || h.id === "adult_high_bp") return `BP ${value}`;
      if (h.id === "severe_anaemia" || h.id === "anaemia") return `${pick(FIELDS.hb, lang)} ${value}`;
      return h.id === "high_sugar" ? `${pick(FIELDS.sugar, lang)} ${value}` : reasonLabel(h.id, lang);
    })
    .join(", ");
}

/** Said aloud once the microphone is off: the action first, then the reasons. */
export const spokenAlert = (hits: RuleHit[], lang: AppLang): string =>
  `${pick(LEVEL[hits[0].level], lang)}. ${spokenReasons(hits, lang)}.`;

/** Everything above that the app may say aloud; the voice word list is tested against it. */
export const spokenSafetyText = (lang: AppLang): string[] => [
  ...Object.values(REASONS).map((t) => pick(t, lang)),
  ...Object.values(LEVEL).map((t) => pick(t, lang)),
  ...Object.values(FIELDS).map((t) => pick(t, lang)),
  ...Object.values(LINES).map((t) => pick(t, lang)),
];

export const decidesLine = (lang: AppLang): string => safetyCopy(lang).decides;
