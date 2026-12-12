/** copy.ts – Wording of the `/record` screen, and how a stored value is shown. */

import { formatDisplayDate } from "../dates";
import type { AppLang } from "../lang";
import type { FormValue } from "./parse";
import { FORMS, pick, type FormField, type FormSchema, type Text } from "./schemas";

const T = (hi: string, en: string, mr: string, kn: string): Text => ({ hi, en, mr, kn });

const COPY = {
  title: T("Boliye, form bharega", "Speak, the form fills itself", "बोला, फॉर्म भरेल", "ಮಾತನಾಡಿ, ಫಾರ್ಮ್ ತುಂಬುತ್ತದೆ"),
  choose: T("Aaj kaunsi visit hai?", "Which visit is this?", "आज कोणती भेट आहे?", "ಇದು ಯಾವ ಭೇಟಿ?"),
  chooseHint: T("Tap karein, ya Voice Guide ko boliye: teekakaran kholo.", "Tap one, or tell the Voice Guide: open immunisation.", "टॅप करा, किंवा Voice Guide ला सांगा: लसीकरण उघडा.", "ಒತ್ತಿ, ಅಥವಾ Voice Guide ಗೆ ಹೇಳಿ: open immunisation."),
  pregnancy: T("Garbhavastha (ANC)", "Pregnancy (ANC)", "गरोदरपण (ANC)", "ಗರ್ಭಧಾರಣೆ (ANC)"),
  fieldsCount: T("jaankari", "details", "तपशील", "ವಿವರಗಳು"),
  household: T("Ghar", "Household", "कुटुंब", "ಮನೆ"),
  chooseHousehold: T("Ghar chunein", "Choose a household", "कुटुंब निवडा", "ಮನೆ ಆಯ್ಕೆಮಾಡಿ"),
  person: T("Kiske liye (naam)", "For whom (name)", "कोणासाठी (नाव)", "ಯಾರಿಗಾಗಿ (ಹೆಸರು)"),
  sayLike: T("Aise boliye", "Say it like this", "असे बोला", "ಹೀಗೆ ಹೇಳಿ"),
  tryExample: T("Udaharan chalayein (simulated)", "Run the example (simulated)", "उदाहरण चालवा (simulated)", "ಉದಾಹರಣೆ ಚಲಾಯಿಸಿ (simulated)"),
  simulated: T("Simulated – asli awaaz nahi", "Simulated, not live speech", "Simulated – खरा आवाज नाही", "Simulated – ನಿಜವಾದ ಧ್ವನಿ ಅಲ್ಲ"),
  speak: T("Boliye", "Speak", "बोला", "ಮಾತನಾಡಿ"),
  stop: T("Rukein", "Stop", "थांबा", "ನಿಲ್ಲಿಸಿ"),
  words: T("Aapke shabd (badal sakti hain)", "Your words (you can edit)", "तुमचे शब्द (बदलू शकता)", "ನಿಮ್ಮ ಮಾತು (ತಿದ್ದಬಹುದು)"),
  wordsHint: T("Yahan likh bhi sakti hain", "You can also type here", "इथे टाइपही करू शकता", "ಇಲ್ಲಿ ಟೈಪ್ ಕೂಡ ಮಾಡಬಹುದು"),
  clear: T("Saaf karein", "Clear", "साफ करा", "ಅಳಿಸಿ"),
  askRest: T("Baaki poochho", "Ask me the rest", "बाकी विचारा", "ಉಳಿದದ್ದನ್ನು ಕೇಳಿ"),
  askStop: T("Poochhna band karein", "Stop asking", "विचारणे थांबवा", "ಕೇಳುವುದನ್ನು ನಿಲ್ಲಿಸಿ"),
  askDone: T("Sab poochh liya. Check karke save karein.", "That was everything. Check it, then save.", "सगळे विचारले. तपासून जतन करा.", "ಎಲ್ಲವೂ ಮುಗಿಯಿತು. ಪರಿಶೀಲಿಸಿ ಉಳಿಸಿ."),
  notUnderstood: T("Samajh nahi aaya. Dobara boliye, ya boliye: pata nahi.", "I did not get that. Say it again, or say: not known.", "समजले नाही. पुन्हा बोला, किंवा म्हणा: माहीत नाही.", "ಅರ್ಥವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ."),
  answer: T("Jawab", "Answer", "उत्तर", "ಉತ್ತರ"),
  lastTime: T("Pichhli baar", "Last time", "मागच्या वेळी", "ಕಳೆದ ಬಾರಿ"),
  empty: T("Abhi nahi bataya", "Not said yet", "अजून सांगितले नाही", "ಇನ್ನೂ ಹೇಳಿಲ್ಲ"),
  notRecorded: T("Darj nahi hua", "Not recorded", "नोंदवले नाही", "ದಾಖಲಾಗಿಲ್ಲ"),
  yes: T("Haan", "Yes", "होय", "ಹೌದು"),
  no: T("Nahi", "No", "नाही", "ಇಲ್ಲ"),
  heard: T("Suna", "Heard", "ऐकले", "ಕೇಳಿದ್ದು"),
  correctedFrom: T("Pehle kaha tha", "Said first", "आधी सांगितले", "ಮೊದಲು ಹೇಳಿದ್ದು"),
  range: T("Yeh sahi suna?", "Did I hear this right?", "हे बरोबर ऐकले?", "ಇದು ಸರಿಯಾಗಿ ಕೇಳಿತೇ?"),
  twoValues: T("Do alag baatein suni", "I heard two values", "दोन वेगळी मूल्ये ऐकली", "ಎರಡು ಮೌಲ್ಯಗಳು ಕೇಳಿದವು"),
  vagueDate: T("Tareekh saaf nahi hai. Din ya tareekh boliye.", "The date is not clear. Say the day or the date.", "तारीख स्पष्ट नाही. दिवस किंवा तारीख सांगा.", "ದಿನಾಂಕ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ. ದಿನ ಹೇಳಿ."),
  right: T("Sahi hai", "It is right", "बरोबर आहे", "ಸರಿ ಇದೆ"),
  edit: T("Badlein", "Change", "बदला", "ಬದಲಿಸಿ"),
  set: T("Theek", "Set", "ठीक", "ಸರಿ"),
  needHousehold: T("Pehle ghar chunein.", "Choose the household first.", "आधी कुटुंब निवडा.", "ಮೊದಲು ಮನೆ ಆಯ್ಕೆಮಾಡಿ."),
  nothingYet: T("Abhi kuch darj nahi hua. Pehle boliye ya likhiye.", "Nothing is filled in yet. Speak or type first.", "अजून काही नोंदवले नाही. आधी बोला किंवा लिहा.", "ಇನ್ನೂ ಏನೂ ದಾಖಲಾಗಿಲ್ಲ. ಮೊದಲು ಮಾತನಾಡಿ."),
  save: T("Maine check kiya, save karein", "I checked this, save it", "मी तपासले, जतन करा", "ನಾನು ಪರಿಶೀಲಿಸಿದೆ, ಉಳಿಸಿ"),
  saveNote: T("Jo nahi bataya, woh “Darj nahi hua” rahega.", "Anything not said stays “Not recorded”.", "जे सांगितले नाही ते “नोंदवले नाही” राहील.", "ಹೇಳದಿದ್ದದ್ದು “ದಾಖಲಾಗಿಲ್ಲ” ಎಂದು ಉಳಿಯುತ್ತದೆ."),
  saveFailed: T("Save nahi hua. Jaankari yahin hai, dobara koshish karein.", "It was not saved. Everything is still here, please try again.", "जतन झाले नाही. माहिती इथेच आहे, पुन्हा प्रयत्न करा.", "ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."),
  phoneOnly: T(
    "Yeh form phone par aur aapke backup mein hai. Cloud sync abhi ghar, pregnancy visit aur follow-up ke liye hai.",
    "This form is on the phone and in your backup. Cloud sync currently covers households, pregnancy visits and follow-ups.",
    "हा फॉर्म फोनवर आणि तुमच्या बॅकअपमध्ये आहे. क्लाउड सिंक सध्या कुटुंब, गरोदरपण भेट आणि फॉलो-अपसाठी आहे.",
    "ಈ ಫಾರ್ಮ್ ಫೋನ್‌ನಲ್ಲಿ ಮತ್ತು ನಿಮ್ಮ ಬ್ಯಾಕಪ್‌ನಲ್ಲಿದೆ."
  ),
  another: T("Doosri visit", "Another visit", "दुसरी भेट", "ಇನ್ನೊಂದು ಭೇಟಿ"),
  seeAll: T("Saari entries dekhein", "See all entries", "सर्व नोंदी पहा", "ಎಲ್ಲಾ ನಮೂದುಗಳು"),
  cardOnly: T("Teeke wahi likhe jate hain jo aap card se padhti hain. App khud kuch tay nahi karta.", "Vaccines are noted exactly as you read them from the card. The app works nothing out.", "लसी तुम्ही कार्डवरून वाचता तशाच नोंदवल्या जातात. ॲप स्वतः काही ठरवत नाही.", "ಕಾರ್ಡ್‌ನಲ್ಲಿ ಓದಿದಂತೆಯೇ ಲಸಿಕೆ ದಾಖಲಾಗುತ್ತದೆ."),
};
export type FormCopy = Record<keyof typeof COPY, string>;

export function formCopy(lang: AppLang): FormCopy {
  return Object.fromEntries(Object.entries(COPY).map(([k, v]) => [k, pick(v, lang)])) as FormCopy;
}

export const NOT_RECORDED = "not_recorded";

export function showValue(field: FormField, value: FormValue | null | undefined, lang: AppLang): string {
  const c = formCopy(lang);
  if (value === null || value === undefined || value === NOT_RECORDED) return c.notRecorded;
  if (typeof value === "boolean") return value ? c.yes : c.no;
  if (field.type === "date") return formatDisplayDate(String(value));
  const unit = field.type === "number" ? field.unit : "";
  return unit ? `${value} ${unit}` : String(value);
}

/** Stored fields of an activity with their labels; null if it was not made with one of these forms. */
export function describeFields(
  activity: { subtype: string; fields: Record<string, FormValue | undefined> },
  lang: AppLang
): Array<{ id: string; label: string; value: string }> | null {
  const form: FormSchema | undefined = FORMS.find((f) => f.subtype === activity.subtype);
  if (!form) return null;
  const known = form.fields.filter((f) => activity.fields[f.id] !== undefined);
  // The older checklist stores only ticked items under its own names.
  if (Object.keys(activity.fields).some((k) => !form.fields.some((f) => f.id === k))) return null;
  return known.map((f) => ({ id: f.id, label: pick(f.label, lang), value: showValue(f, activity.fields[f.id], lang) }));
}
