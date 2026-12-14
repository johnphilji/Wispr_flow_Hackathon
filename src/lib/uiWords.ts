/**
 * uiWords.ts – Short labels that used to be typed straight into the screens in one language.
 * Keyed by the English text; Hindi comes from the Hinglish column (see hindiCopy.ts).
 */

import { hindiText } from "./hindiCopy";
import type { AppLang } from "./lang";
import type { ReferralStatus } from "./types";

/** English: [Hinglish, Marathi, Kannada] */
const W = {
  Referrals: ["Referral", "संदर्भ", "ರೆಫರಲ್‌ಗಳು"],
  "Who was sent where, and whether they were seen. Nothing closes by itself.": ["Kise kahan bheja, aur dikhaya ya nahi. Apne aap kuch band nahi hota.", "कोणाला कुठे पाठवले आणि दाखवले का. आपोआप काहीही बंद होत नाही.", "ಯಾರನ್ನು ಎಲ್ಲಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ, ತೋರಿಸಿದ್ದಾರೆಯೇ. ತಾನಾಗಿಯೇ ಏನೂ ಮುಚ್ಚುವುದಿಲ್ಲ."],
  "Hide private": ["Niji jaankari chhupayein", "खाजगी माहिती लपवा", "ಖಾಸಗಿ ಮರೆಮಾಡಿ"],
  "Show private": ["Niji jaankari dikhayein", "खाजगी माहिती दाखवा", "ಖಾಸಗಿ ತೋರಿಸಿ"],
  "New referral": ["Naya referral", "नवीन संदर्भ", "ಹೊಸ ರೆಫರಲ್"],
  "No referrals here": ["Yahan koi referral nahi hai", "येथे कोणताही संदर्भ नाही", "ಇಲ್ಲಿ ರೆಫರಲ್ ಇಲ್ಲ"],
  "Tap “New referral” to add one.": ["Jodne ke liye “Naya referral” dabayein.", "जोडण्यासाठी “नवीन संदर्भ” दाबा.", "ಸೇರಿಸಲು “ಹೊಸ ರೆಫರಲ್” ಒತ್ತಿ."],
  Private: ["Niji", "खाजगी", "ಖಾಸಗಿ"],
  Demo: ["Demo", "डेमो", "ಡೆಮೊ"],
  "Follow-up": ["Follow-up", "पुढील काम", "ಫಾಲೋ-ಅಪ್"],
  "Transport needed": ["Gaadi chahiye", "वाहन हवे", "ವಾಹನ ಬೇಕು"],
  "Escort needed": ["Saath jaane wala chahiye", "सोबत कोणी हवे", "ಜೊತೆಗಾರರು ಬೇಕು"],
  Outcome: ["Kya hua", "काय झाले", "ಏನಾಯಿತು"],
  Hidden: ["Chhupa hua", "लपवलेले", "ಮರೆಮಾಡಲಾಗಿದೆ"],
  "Update status": ["Haal badlein", "स्थिती बदला", "ಸ್ಥಿತಿ ಬದಲಿಸಿ"],
  "This only keeps a note. How urgent it is must come from the ANM, CHO or doctor.": ["Yeh sirf likhkar rakhta hai. Kitna zaroori hai, yeh ANM, CHO ya doctor batayenge.", "हे फक्त नोंद ठेवते. किती तातडीचे आहे ते एएनएम, सीएचओ किंवा डॉक्टर सांगतील.", "ಇದು ಕೇವಲ ದಾಖಲೆ. ಎಷ್ಟು ತುರ್ತು ಎಂದು ANM, CHO ಅಥವಾ ವೈದ್ಯರು ಹೇಳುತ್ತಾರೆ."],
  Household: ["Ghar", "घर", "ಮನೆ"],
  "Family member (optional)": ["Parivar ka sadasya (zaroori nahi)", "कुटुंबातील सदस्य (ऐच्छिक)", "ಕುಟುಂಬ ಸದಸ್ಯ (ಐಚ್ಛಿಕ)"],
  "Write the name below": ["Naam neeche likhein", "नाव खाली लिहा", "ಹೆಸರನ್ನು ಕೆಳಗೆ ಬರೆಯಿರಿ"],
  "Person's name": ["Vyakti ka naam", "व्यक्तीचे नाव", "ವ್ಯಕ್ತಿಯ ಹೆಸರು"],
  Programme: ["Karyakram", "कार्यक्रम", "ಕಾರ್ಯಕ್ರಮ"],
  "Reason for referral": ["Bhejne ka kaaran", "पाठवण्याचे कारण", "ಕಳುಹಿಸುವ ಕಾರಣ"],
  "e.g. BP check": ["Jaise: BP jaanch", "उदा. बीपी तपासणी", "ಉದಾ. ಬಿಪಿ ತಪಾಸಣೆ"],
  "Hospital or centre": ["Aspatal ya kendra", "रुग्णालय किंवा केंद्र", "ಆಸ್ಪತ್ರೆ ಅಥವಾ ಕೇಂದ್ರ"],
  "Follow-up date": ["Follow-up ki taareekh", "पुढील कामाची तारीख", "ಫಾಲೋ-ಅಪ್ ದಿನಾಂಕ"],
  "How urgent (as the ANM or doctor said)": ["Kitna zaroori (jaisa ANM ya doctor ne bataya)", "किती तातडीचे (एएनएम किंवा डॉक्टरांनी सांगितल्याप्रमाणे)", "ಎಷ್ಟು ತುರ್ತು (ANM ಅಥವಾ ವೈದ್ಯರು ಹೇಳಿದಂತೆ)"],
  Routine: ["Saamaanya", "सामान्य", "ಸಾಮಾನ್ಯ"],
  Priority: ["Pehle", "प्राधान्य", "ಆದ್ಯತೆ"],
  Urgent: ["Turant", "तातडीचे", "ತುರ್ತು"],
  "Hide private details": ["Niji jaankari chhupayein", "खाजगी तपशील लपवा", "ಖಾಸಗಿ ವಿವರ ಮರೆಮಾಡಿ"],
  Save: ["Save karein", "जतन करा", "ಉಳಿಸಿ"],
  "I checked with the person or the ANM: they were seen.": ["Maine us vyakti ya ANM se pooch liya: dikha diya gaya hai.", "मी त्या व्यक्तीला किंवा एएनएमला विचारले: दाखवले आहे.", "ನಾನು ವ್ಯಕ್ತಿ ಅಥವಾ ANM ಬಳಿ ಕೇಳಿದೆ: ತೋರಿಸಲಾಗಿದೆ."],
  Notes: ["Note", "टीप", "ಟಿಪ್ಪಣಿ"],
  "What did the hospital or ANM say?": ["Aspatal ya ANM ne kya kaha?", "रुग्णालय किंवा एएनएम काय म्हणाले?", "ಆಸ್ಪತ್ರೆ ಅಥವಾ ANM ಏನು ಹೇಳಿದರು?"],
  Seen: ["Dikha diya", "दाखवले", "ತೋರಿಸಲಾಗಿದೆ"],
  "Close referral": ["Referral band karein", "संदर्भ बंद करा", "ರೆಫರಲ್ ಮುಚ್ಚಿ"],
  "Follow-up needed": ["Phir dekhna hai", "पुन्हा पाहायचे आहे", "ಮತ್ತೆ ನೋಡಬೇಕು"],
  "Could not reach": ["Sampark nahi hua", "संपर्क झाला नाही", "ಸಂಪರ್ಕವಾಗಲಿಲ್ಲ"],
  Planned: ["Bhejna hai", "पाठवायचे आहे", "ಕಳುಹಿಸಬೇಕು"],
  Sent: ["Bhej diya", "पाठवले", "ಕಳುಹಿಸಲಾಗಿದೆ"],
  Closed: ["Band", "बंद", "ಮುಚ್ಚಲಾಗಿದೆ"],
  All: ["Sab", "सर्व", "ಎಲ್ಲಾ"],
  Open: ["Baaki", "बाकी", "ಬಾಕಿ"],
  "Loading…": ["Khul raha hai…", "उघडत आहे…", "ತೆರೆಯುತ್ತಿದೆ…"],
  "Add home": ["Naya ghar", "नवीन घर", "ಹೊಸ ಮನೆ"],
  "Family name": ["Parivar ka naam", "कुटुंबाचे नाव", "ಕುಟುಂಬದ ಹೆಸರು"],
  "House number": ["Ghar ka number", "घर क्रमांक", "ಮನೆ ಸಂಖ್ಯೆ"],
  Village: ["Gaon", "गाव", "ಗ್ರಾಮ"],
  "Head of family": ["Ghar ke mukhiya", "कुटुंब प्रमुख", "ಕುಟುಂಬದ ಮುಖ್ಯಸ್ಥರು"],
  Address: ["Pata", "पत्ता", "ವಿಳಾಸ"],
  "Anything to remember (optional)": ["Yaad rakhne wali baat (zaroori nahi)", "लक्षात ठेवण्यासारखे (ऐच्छिक)", "ನೆನಪಿಡಬೇಕಾದದ್ದು (ಐಚ್ಛಿಕ)"],
  "The family agreed to have this kept on this phone.": ["Parivar ne yeh jaankari is phone par rakhne ki haan ki hai.", "ही माहिती या फोनवर ठेवण्यास कुटुंबाने होकार दिला आहे.", "ಈ ಮಾಹಿತಿಯನ್ನು ಈ ಫೋನ್‌ನಲ್ಲಿ ಇಡಲು ಕುಟುಂಬ ಒಪ್ಪಿದೆ."],
  "e.g.": ["Jaise:", "उदा.", "ಉದಾ."],
  See: ["Dekhein", "पहा", "ನೋಡಿ"],
  Members: ["Sadasya", "सदस्य", "ಸದಸ್ಯರು"],
  "No family members added yet.": ["Abhi koi sadasya nahi joda gaya.", "अजून कोणताही सदस्य जोडलेला नाही.", "ಇನ್ನೂ ಯಾವ ಸದಸ್ಯರನ್ನೂ ಸೇರಿಸಿಲ್ಲ."],
  "Main menu": ["Menu", "मेनू", "ಮೆನು"],
  "Go back": ["Wapas jayein", "मागे जा", "ಹಿಂದೆ ಹೋಗಿ"],
  "Change language": ["Bhasha badlein", "भाषा बदला", "ಭಾಷೆ ಬದಲಿಸಿ"],
  "Your account": ["Aapka account", "तुमचे खाते", "ನಿಮ್ಮ ಖಾತೆ"],
  "Log out": ["Log out karein", "लॉग आउट करा", "ಲಾಗ್ ಔಟ್"],
  Home: ["Home", "होम", "ಮುಖಪುಟ"],
  Close: ["Band karein", "बंद करा", "ಮುಚ್ಚಿ"],
  "Write the woman's name": ["Mahila ka naam likhein", "महिलेचे नाव लिहा", "ಮಹಿಳೆಯ ಹೆಸರು ಬರೆಯಿರಿ"],
  Less: ["Kam", "कमी", "ಕಡಿಮೆ"],
  More: ["Zyada", "जास्त", "ಹೆಚ್ಚು"],
  "Not recorded": ["Darj nahi", "नोंद नाही", "ದಾಖಲಿಸಿಲ್ಲ"],
  Haemoglobin: ["Hemoglobin", "हिमोग्लोबिन", "ಹಿಮೋಗ್ಲೋಬಿನ್"],
  "Blood pressure": ["Blood pressure", "रक्तदाब", "ರಕ್ತದೊತ್ತಡ"],
  Corrections: ["Sudhaar", "दुरुस्त्या", "ತಿದ್ದುಪಡಿಗಳು"],
  Corrected: ["Sudhara gaya", "दुरुस्त", "ಸರಿಪಡಿಸಲಾಗಿದೆ"],
  "Last visit": ["Pichhli visit", "मागील भेट", "ಹಿಂದಿನ ಭೇಟಿ"],
  "Comparison with previous visit": ["Pichhli visit se tulna", "मागील भेटीशी तुलना", "ಹಿಂದಿನ ಭೇಟಿಯೊಂದಿಗೆ ಹೋಲಿಕೆ"],
  Changed: ["Badla", "बदलले", "ಬದಲಾಗಿದೆ"],
  New: ["Naya", "नवीन", "ಹೊಸದು"],
  Unchanged: ["Wahi hai", "तेच आहे", "ಬದಲಾಗಿಲ್ಲ"],
  "Not recorded now": ["Abhi darj nahi", "आता नोंद नाही", "ಈಗ ದಾಖಲಿಸಿಲ್ಲ"],
  "Follow-up actions": ["Agle kaam", "पुढील कामे", "ಮುಂದಿನ ಕೆಲಸಗಳು"],
  "No follow-up actions recorded yet.": ["Abhi koi follow-up darj nahi hai.", "अजून कोणतेही पुढील काम नोंदवलेले नाही.", "ಇನ್ನೂ ಯಾವ ಫಾಲೋ-ಅಪ್ ದಾಖಲಾಗಿಲ್ಲ."],
  Due: ["Taareekh", "तारीख", "ದಿನಾಂಕ"],
  Completed: ["Poora hua", "पूर्ण", "ಪೂರ್ಣ"],
  Pending: ["Baaki", "बाकी", "ಬಾಕಿ"],
  "Not completed": ["Nahi hua", "नाही झाले", "ಆಗಿಲ್ಲ"],
  "Add next follow-up (speak or type)": ["Agla follow-up jodein (bolein ya likhein)", "पुढील काम जोडा (बोला किंवा लिहा)", "ಮುಂದಿನ ಫಾಲೋ-ಅಪ್ ಸೇರಿಸಿ (ಮಾತನಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ)"],
  "e.g. Check Hb next week": ["Jaise: Agle hafte Hb check karwana hai", "उदा. पुढच्या आठवड्यात Hb तपासा", "ಉದಾ. ಮುಂದಿನ ವಾರ Hb ಪರೀಕ್ಷಿಸಿ"],
  "Add follow-up": ["Follow-up jodein", "काम जोडा", "ಫಾಲೋ-ಅಪ್ ಸೇರಿಸಿ"],
  "Referral saved.": ["Referral save ho gaya.", "रेफरल जतन झाले.", "ರೆಫರಲ್ ಉಳಿಸಲಾಗಿದೆ."],
  "Status updated.": ["Status badal gaya.", "स्थिती बदलली.", "ಸ್ಥಿತಿ ಬದಲಾಗಿದೆ."],
  "Not saved. Please try again.": ["Save nahi hua. Phir koshish karein.", "जतन झाले नाही. पुन्हा प्रयत्न करा.", "ಉಳಿಸಲಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."],
  "First tick the box above: you checked that they were seen.": ["Pehle upar ke box par tick karein: aapne pata kiya ki unhe dekha gaya.", "आधी वरच्या चौकटीत खूण करा: त्यांना तपासले गेले हे तुम्ही विचारले.", "ಮೊದಲು ಮೇಲಿನ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಗುರುತು ಹಾಕಿ: ಅವರನ್ನು ನೋಡಲಾಗಿದೆ ಎಂದು ನೀವು ಕೇಳಿದ್ದೀರಿ."],
  "Visits today": ["Aaj ki visit", "आजच्या भेटी", "ಇಂದಿನ ಭೇಟಿಗಳು"],
  // After saving a visit
  "Saved on this phone and in the cloud.": ["Is phone par aur cloud mein save ho gaya.", "या फोनवर आणि क्लाउडमध्ये जतन झाले.", "ಈ ಫೋನ್ ಮತ್ತು ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ."],
  "Saved on this phone. Sending to the cloud…": ["Is phone par save ho gaya. Cloud mein bhej rahe hain…", "या फोनवर जतन झाले. क्लाउडमध्ये पाठवत आहे…", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಕ್ಲೌಡ್‌ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…"],
  "Saved on this phone. It will go to the cloud by itself when the internet is back.": ["Is phone par save ho gaya. Internet aate hi apne aap cloud mein jayega.", "या फोनवर जतन झाले. इंटरनेट आल्यावर आपोआप क्लाउडमध्ये जाईल.", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ತಾನಾಗಿಯೇ ಕ್ಲೌಡ್‌ಗೆ ಹೋಗುತ್ತದೆ."],
  "Saved on this phone. Log in to save it in the cloud too.": ["Is phone par save ho gaya. Cloud mein bhi rakhne ke liye log in karein.", "या फोनवर जतन झाले. क्लाउडमध्येही ठेवण्यासाठी लॉग इन करा.", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಕ್ಲೌಡ್‌ನಲ್ಲೂ ಉಳಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ."],
  "Saved on this phone. This is demo data, so it does not go to the cloud.": ["Is phone par save ho gaya. Yeh demo data hai, isliye cloud mein nahi jata.", "या फोनवर जतन झाले. हा डेमो डेटा आहे, म्हणून क्लाउडमध्ये जात नाही.", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಇದು ಡೆಮೊ ಡೇಟಾ, ಆದ್ದರಿಂದ ಕ್ಲೌಡ್‌ಗೆ ಹೋಗುವುದಿಲ್ಲ."],
  "Saved on this phone, but not in the cloud yet. Open Backup to see why.": ["Is phone par save ho gaya, par cloud mein abhi nahi. Kaaran ke liye backup kholein.", "या फोनवर जतन झाले, पण क्लाउडमध्ये अजून नाही. कारणासाठी बॅकअप उघडा.", "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ, ಆದರೆ ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಇನ್ನೂ ಇಲ್ಲ. ಕಾರಣಕ್ಕೆ ಬ್ಯಾಕಪ್ ತೆರೆಯಿರಿ."],
  // Titles of the demo tasks
  "Pregnancy check-up & BP": ["Garbhavastha ki jaanch aur BP", "गरोदरपणाची तपासणी आणि बीपी", "ಗರ್ಭಿಣಿ ತಪಾಸಣೆ ಮತ್ತು ಬಿಪಿ"],
  "Deliver iron tablets": ["Iron ki goli dena", "लोहाच्या गोळ्या देणे", "ಕಬ್ಬಿಣದ ಮಾತ್ರೆ ಕೊಡುವುದು"],
  "Routine weight & Hb check": ["Wajan aur Hb ki jaanch", "वजन आणि Hb तपासणी", "ತೂಕ ಮತ್ತು Hb ತಪಾಸಣೆ"],
  "Child vaccine, 9 months (check MCP card)": ["Bacche ka teeka, 9 mahine (MCP card dekhein)", "बाळाची लस, 9 महिने (MCP कार्ड पहा)", "ಮಗುವಿನ ಲಸಿಕೆ, 9 ತಿಂಗಳು (MCP ಕಾರ್ಡ್ ನೋಡಿ)"],
  "Routine ANC / Hb check at SHC-AAM (synthetic demo)": ["ANC aur Hb ki jaanch (demo)", "ANC आणि Hb तपासणी (डेमो)", "ANC ಮತ್ತು Hb ತಪಾಸಣೆ (ಡೆಮೊ)"],
  Microphone: ["Mic se", "माइकवरून", "ಮೈಕ್‌ನಿಂದ"],
  "Microphone (edited)": ["Mic se (badla gaya)", "माइकवरून (बदललेले)", "ಮೈಕ್‌ನಿಂದ (ಬದಲಿಸಲಾಗಿದೆ)"],
  Typed: ["Likha hua", "लिहिलेले", "ಬರೆದದ್ದು"],
  "Simulated input": ["Nakli demo, asli awaaz nahi", "नमुना, खरा आवाज नाही", "ಮಾದರಿ, ನಿಜ ಧ್ವನಿ ಅಲ್ಲ"],
} as const;

export type UiWord = keyof typeof W;
export const UI_WORDS = Object.keys(W) as UiWord[];

export function ui(lang: AppLang, en: UiWord): string {
  if (lang === "en") return en;
  const [roman, mr, kn] = W[en];
  return lang === "mr" ? mr : lang === "kn" ? kn : lang === "hi" ? hindiText(roman) : roman;
}

/** A saved title the app itself wrote for the demo; anything she wrote is shown as she wrote it. */
export const titleIn = (lang: AppLang, title: string): string => (title in W ? ui(lang, title as UiWord) : title);

export const REFERRAL_STATUS_WORD: Record<ReferralStatus, UiWord> = {
  draft: "Planned",
  referred: "Sent",
  visit_pending: "Pending",
  attended: "Seen",
  follow_up_required: "Follow-up needed",
  closed: "Closed",
  unable_to_contact: "Could not reach",
};
