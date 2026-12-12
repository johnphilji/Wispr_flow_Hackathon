/**
 * numbers.ts – Numbers as spoken words. The 0–99 tables are from AI4Bharat indic-numtowords (MIT).
 */

export type SpokenLang = "hi" | "mr" | "kn" | "en";

const TABLE: Record<"hi" | "mr" | "kn", string[]> = {
  hi: (
    "शून्य एक दो तीन चार पाँच छह सात आठ नौ " +
    "दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस " +
    "बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस " +
    "तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस " +
    "चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास " +
    "पचास इक्यावन बावन तिरेपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ " +
    "साठ इकसठ बासठ तिरेसठ चौंसठ पैंसठ छियासठ सरसठ अड़सठ उनहत्तर " +
    "सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी " +
    "अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अठासी नवासी " +
    "नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे"
  ).split(" "),
  mr: (
    "शून्य एक दोन तीन चार पाच सहा सात आठ नऊ " +
    "दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस " +
    "वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस " +
    "तीस एकतीस बत्तीस तेहेतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस " +
    "चाळीस एक्केचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास " +
    "पन्नास एक्कावन्न बावन्न त्रेपन्न चौपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ " +
    "साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर " +
    "सत्तर एकाहत्तर बाहत्तर त्र्याहत्तर चौर्याहत्तर पंचाहत्तर शाहत्तर सत्त्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी " +
    "ऐंशी एक्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंचाऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद " +
    "नव्वद एक्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंचाण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्याण्णव"
  ).split(" "),
  kn: (
    "ಸೊನ್ನೆ ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು " +
    "ಹತ್ತು ಹನ್ನೊಂದು ಹನ್ನೆರಡು ಹದಿಮೂರು ಹದಿನಾಲ್ಕು ಹದಿನೈದು ಹದಿನಾರು ಹದಿನೇಳು ಹದಿನೆಂಟು ಹತ್ತೊಂಬತ್ತು " +
    "ಇಪ್ಪತ್ತು ಇಪ್ಪತ್ತೊಂದು ಇಪ್ಪತ್ತೆರಡು ಇಪ್ಪತ್ಮೂರು ಇಪ್ಪತ್ನಾಲ್ಕು ಇಪ್ಪತ್ತೈದು ಇಪ್ಪತ್ತಾರು ಇಪ್ಪತ್ತೇಳು ಇಪ್ಪತ್ತೆಂಟು ಇಪ್ಪತ್ತೊಂಬತ್ತು " +
    "ಮೂವತ್ತು ಮೂವತ್ತೊಂದು ಮೂವತ್ತೆರಡು ಮೂವತ್ಮೂರು ಮೂವತ್ನಾಲ್ಕು ಮೂವತ್ತೈದು ಮೂವತ್ತಾರು ಮೂವತ್ತೇಳು ಮೂವತ್ತೆಂಟು ಮೂವತ್ತೊಂಬತ್ತು " +
    "ನಲವತ್ತು ನಲವತ್ತೊಂದು ನಲವತ್ತೆರಡು ನಲವತ್ಮೂರು ನಲವತ್ನಾಲ್ಕು ನಲವತ್ತೈದು ನಲವತ್ತಾರು ನಲವತ್ತೇಳು ನಲವತ್ತೆಂಟು ನಲವತ್ತೊಂಬತ್ತು " +
    "ಐವತ್ತು ಐವತ್ತೊಂದು ಐವತ್ತೆರಡು ಐವತ್ಮೂರು ಐವತ್ನಾಲ್ಕು ಐವತ್ತೈದು ಐವತ್ತಾರು ಐವತ್ತೇಳು ಐವತ್ತೆಂಟು ಐವತ್ತೊಂಬತ್ತು " +
    "ಅರವತ್ತು ಅರವತ್ತೊಂದು ಅರವತ್ತೆರಡು ಅರವತ್ಮೂರು ಅರವತ್ನಾಲ್ಕು ಅರವತ್ತೈದು ಅರವತ್ತಾರು ಅರವತ್ತೇಳು ಅರವತ್ತೆಂಟು ಅರವತ್ತೊಂಬತ್ತು " +
    "ಎಪ್ಪತ್ತು ಎಪ್ಪತ್ತೊಂದು ಎಪ್ಪತ್ತೆರಡು ಎಪ್ಪತ್ಮೂರು ಎಪ್ಪತ್ನಾಲ್ಕು ಎಪ್ಪತ್ತೈದು ಎಪ್ಪತ್ತಾರು ಎಪ್ಪತ್ತೇಳು ಎಪ್ಪತ್ತೆಂಟು ಎಪ್ಪತ್ತೊಂಬತ್ತು " +
    "ಎಂಬತ್ತು ಎಂಬತ್ತೊಂದು ಎಂಬತ್ತೆರಡು ಎಂಬತ್ಮೂರು ಎಂಬತ್ನಾಲ್ಕು ಎಂಬತ್ತೈದು ಎಂಬತ್ತಾರು ಎಂಬತ್ತೇಳು ಎಂಬತ್ತೆಂಟು ಎಂಬತ್ತೊಂಬತ್ತು " +
    "ತೊಂಬತ್ತು ತೊಂಬತ್ತೊಂದು ತೊಂಬತ್ತೆರಡು ತೊಂಬತ್ಮೂರು ತೊಂಬತ್ನಾಲ್ಕು ತೊಂಬತ್ತೈದು ತೊಂಬತ್ತಾರು ತೊಂಬತ್ತೇಳು ತೊಂಬತ್ತೆಂಟು ತೊಂಬತ್ತೊಂಬತ್ತು"
  ).split(" "),
};
const EN_ONES = (
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen " +
  "sixteen seventeen eighteen nineteen"
).split(" ");
const EN_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

const KN_HUNDREDS = "_ ನೂರ ಇನ್ನೂರ ಮುನ್ನೂರ ನಾನೂರ ಐನೂರ ಆರುನೂರ ಏಳುನೂರ ಎಂಟುನೂರ ಒಂಬೈನೂರ".split(" ");

function english(n: number): string {
  if (n < 20) return EN_ONES[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? ` ${EN_ONES[n % 10]}` : "");
  if (n < 1000) return `${EN_ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${english(n % 100)}` : ""}`;
  if (n < 100000) return `${english(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${english(n % 1000)}` : ""}`;
  return Array.from(String(n), (d) => EN_ONES[Number(d)]).join(" ");
}

/** A whole number in words. Very long numbers (a phone number) are read digit by digit. */
export function wholeNumber(n: number, lang: SpokenLang): string {
  if (lang === "en") return english(n);
  const t = TABLE[lang];
  if (n < 100) return t[n];
  if (n >= 100000) return Array.from(String(n), (d) => t[Number(d)]).join(" ");
  if (n >= 1000) {
    const rest = n % 1000;
    const thousand = { hi: "हज़ार", mr: "हजार", kn: rest ? "ಸಾವಿರದ" : "ಸಾವಿರ" }[lang];
    return `${t[Math.floor(n / 1000)]} ${thousand}${rest ? ` ${wholeNumber(rest, lang)}` : ""}`;
  }
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (lang === "hi") return `${t[hundreds]} सौ${rest ? ` ${t[rest]}` : ""}`;
  if (lang === "mr") return n === 100 ? "शंभर" : `${t[hundreds]}शे${rest ? ` ${t[rest]}` : ""}`;
  return rest ? `${KN_HUNDREDS[hundreds]} ${t[rest]}` : `${KN_HUNDREDS[hundreds]}ು`;
}

/** 6.5 as people say it: साढ़े छह, साडे सहा; other decimals with the word for point. */
export function spokenNumber(raw: string, lang: SpokenLang): string {
  const [whole, fraction] = raw.split(".");
  const n = Number(whole);
  const digits = fraction?.replace(/0+$/, "");
  if (!digits) return wholeNumber(n, lang);
  if (digits === "5" && lang === "hi") return n === 0 ? "आधा" : n === 1 ? "डेढ़" : n === 2 ? "ढाई" : `साढ़े ${wholeNumber(n, lang)}`;
  if (digits === "5" && lang === "mr") return n === 0 ? "अर्धा" : n === 1 ? "दीड" : n === 2 ? "अडीच" : `साडे ${wholeNumber(n, lang)}`;
  const point = { hi: "पॉइंट", mr: "पॉइंट", kn: "ಪಾಯಿಂಟ್", en: "point" }[lang];
  return `${wholeNumber(n, lang)} ${point} ${Array.from(digits, (d) => wholeNumber(Number(d), lang)).join(" ")}`;
}
