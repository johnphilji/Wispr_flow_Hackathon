/**
 * kitStock.ts – How many of each kit item are left, as counted by the worker. A note for herself on
 * this phone: no limits, no advice on who takes what. Names come from the glossary where there is one.
 */

import { langPick, type AppLang } from "./lang";

const KEY = "asha.kit.v1";

const ITEMS = {
  ors: { hi: "ओआरएस", hinglish: "ORS", en: "ORS", mr: "ओआरएस", kn: "ಓಆರ್‌ಎಸ್" },
  zinc: { hi: "ज़िंक", hinglish: "Zinc", en: "Zinc", mr: "झिंक", kn: "ಜಿಂಕ್" },
  ifa: { hi: "आयरन की गोली (IFA)", hinglish: "Iron ki goli (IFA)", en: "Iron tablets (IFA)", mr: "लोहाची गोळी (IFA)", kn: "ಕಬ್ಬಿಣದ ಮಾತ್ರೆ (IFA)" },
  paracetamol: { hi: "पैरासिटामोल", hinglish: "Paracetamol", en: "Paracetamol", mr: "पॅरासिटामॉल", kn: "ಪ್ಯಾರಾಸಿಟಮಾಲ್" },
  albendazole: { hi: "एल्बेंडाज़ोल", hinglish: "Albendazole", en: "Albendazole", mr: "अल्बेंडाझोल", kn: "ಅಲ್ಬೆಂಡಜೋಲ್" },
  cotrimoxazole: { hi: "कोट्रिमोक्साज़ोल", hinglish: "Cotrimoxazole", en: "Cotrimoxazole", mr: "कोट्रिमोक्साझोल", kn: "ಕೋಟ್ರಿಮೋಕ್ಸಜೋಲ್" },
  condom: { hi: "कंडोम", hinglish: "Condom", en: "Condoms", mr: "कंडोम", kn: "ಕಾಂಡೋಮ್" },
  pills: { hi: "गर्भनिरोधक गोली", hinglish: "Garbhnirodhak goli", en: "Contraceptive pills", mr: "गर्भनिरोधक गोळी", kn: "ಗರ್ಭನಿರೋಧಕ ಮಾತ್ರೆ" },
  nischay: { hi: "निश्चय किट", hinglish: "Nischay kit", en: "Nischay kit", mr: "निश्चय किट", kn: "ನಿಶ್ಚಯ್ ಕಿಟ್" },
  napkin: { hi: "सैनिटरी नैपकिन", hinglish: "Sanitary napkin", en: "Sanitary napkins", mr: "सॅनिटरी नॅपकिन", kn: "ಸ್ಯಾನಿಟರಿ ನ್ಯಾಪ್‌ಕಿನ್" },
  ddk: { hi: "डिलीवरी किट (DDK)", hinglish: "Delivery kit (DDK)", en: "Delivery kit (DDK)", mr: "डिलिव्हरी किट (DDK)", kn: "ಹೆರಿಗೆ ಕಿಟ್ (DDK)" },
};
export type KitItem = keyof typeof ITEMS;
export const KIT_ITEMS = Object.keys(ITEMS) as KitItem[];
export const kitName = (id: KitItem, lang: AppLang): string => langPick(ITEMS[id], lang);

const COPY = {
  hi: { title: "किट में क्या बचा है", hint: "ख़ुद गिनकर लिखें। यह सिर्फ़ आपके लिए, इसी फ़ोन पर है।", none: "ख़त्म", more: "बढ़ाएँ", less: "घटाएँ" },
  hinglish: { title: "Kit mein kya bacha hai", hint: "Khud ginkar likhein. Yeh sirf aapke liye, isi phone par hai.", none: "Khatam", more: "Badhayein", less: "Ghatayein" },
  en: { title: "What is left in the kit", hint: "Count and write it yourself. This is only for you, on this phone.", none: "Finished", more: "Add one", less: "Take one away" },
  mr: { title: "किटमध्ये काय शिल्लक आहे", hint: "स्वतः मोजून लिहा. हे फक्त तुमच्यासाठी, याच फोनवर आहे.", none: "संपले", more: "वाढवा", less: "कमी करा" },
  kn: { title: "ಕಿಟ್‌ನಲ್ಲಿ ಏನು ಉಳಿದಿದೆ", hint: "ನೀವೇ ಎಣಿಸಿ ಬರೆಯಿರಿ. ಇದು ನಿಮಗಾಗಿ ಮಾತ್ರ, ಈ ಫೋನ್‌ನಲ್ಲಿದೆ.", none: "ಮುಗಿದಿದೆ", more: "ಹೆಚ್ಚಿಸಿ", less: "ಕಡಿಮೆ ಮಾಡಿ" },
};
export const kitCopy = (lang: AppLang) => langPick(COPY, lang);

export type KitStock = Partial<Record<KitItem, number>>;

/** Only items she has counted; the rest stay "not counted". */
export function getKit(): KitStock {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(KIT_ITEMS.filter((k) => Number.isInteger(raw?.[k]) && (raw[k] as number) >= 0).map((k) => [k, raw[k]]));
  } catch {
    return {};
  }
}
export function setKit(stock: KitStock): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(stock));
    return true;
  } catch {
    return false;
  }
}
