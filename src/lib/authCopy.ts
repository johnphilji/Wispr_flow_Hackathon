/** authCopy.ts – Words for creating an account, signing in and a forgotten password. */

import { langPick, type AppLang } from "./lang";

export type AuthErrorCode =
  | "bad_login"
  | "not_confirmed"
  | "exists"
  | "weak"
  | "bad_email"
  | "no_email_sent"
  | "too_many"
  | "closed"
  | "link_expired"
  | "other_worker"
  | "network"
  | "unknown";

interface AuthCopy {
  passwordHint: string;
  forgot: string;
  forgotTitle: string;
  forgotHelp: string;
  send: string;
  resetSent: (email: string) => string;
  backToSignIn: string;
  checkTitle: string;
  checkHelp: (email: string) => string;
  confirmed: string;
  resend: string;
  resent: string;
  newTitle: string;
  newPassword: string;
  saveNew: string;
  openLogin: string;
  /** Shown to someone making an account, and read aloud on a tap. */
  steps: string[];
  guideTitle: string;
  listen: string;
  /** After a wrong email or password: she may simply have no account yet. */
  makeOne: string;
  timedOut: string;
  /** This copy of the app was built without cloud settings. */
  noAccounts: string;
  err: Record<AuthErrorCode, string>;
}

const COPY: Record<AppLang, AuthCopy> = {
  hi: {
    passwordHint: "कम से कम 6 अक्षर या अंक", forgot: "पासवर्ड भूल गईं?", forgotTitle: "नया पासवर्ड बनाएँ",
    forgotHelp: "अपना ईमेल लिखें। हम एक लिंक भेजेंगे।", send: "लिंक भेजें",
    resetSent: (e) => `अगर ${e} का खाता है, तो लिंक भेज दिया गया है। ईमेल खोलकर उस पर टैप करें।`, backToSignIn: "साइन इन पर वापस",
    checkTitle: "अपना ईमेल देखें", checkHelp: (e) => `${e} पर एक लिंक भेजा है। उस पर टैप करें, फिर यहाँ वापस आएँ। न मिले तो स्पैम भी देखें।`,
    confirmed: "मैंने टैप कर दिया", resend: "ईमेल फिर भेजें", resent: "ईमेल फिर भेज दिया।",
    newTitle: "नया पासवर्ड लिखें", newPassword: "नया पासवर्ड", saveNew: "पासवर्ड सेव करें", openLogin: "साइन इन करें या खाता बनाएँ",
    steps: ["अपना नाम लिखें।", "अपना ईमेल लिखें।", "एक पासवर्ड सोचकर लिखें, और उसे याद रखें।", "खाता बनाएँ दबाएँ। अगर ईमेल में लिंक आए, तो उस पर टैप करें।"],
    guideTitle: "खाता ऐसे बनाएँ", listen: "सुनें", makeOne: "इस ईमेल से नया खाता बनाएँ",
    timedOut: "आपने कई दिन ऐप नहीं खोला, इसलिए फिर से साइन इन करें। आपका डेटा इसी फ़ोन पर सुरक्षित है।",
    noAccounts: "यहाँ खाते चालू नहीं हैं। सब कुछ इसी फ़ोन पर रहेगा।",
    err: {
      bad_login: "ईमेल या पासवर्ड सही नहीं है। नई हैं तो पहले खाता बनाएँ।", not_confirmed: "पहले ईमेल में आए लिंक पर टैप करें।",
      exists: "इस ईमेल का खाता पहले से है। साइन इन करें।", weak: "पासवर्ड कम से कम 6 अक्षर का रखें, जिसे कोई आसानी से न पहचाने।",
      bad_email: "यह ईमेल सही नहीं लगता।", no_email_sent: "ईमेल नहीं भेजा जा सका। अभी बिना खाते के शुरू करें।",
      too_many: "बहुत बार कोशिश हुई। थोड़ी देर बाद करें।", closed: "अभी नए खाते बंद हैं। अपने सुपरवाइज़र से पूछें।",
      link_expired: "यह लिंक पुराना हो गया। नया लिंक मँगाएँ।",
      other_worker: "इस फ़ोन पर दूसरी कार्यकर्ता का डेटा है। पहले वे साइन इन करके सिंक करें, फिर इस फ़ोन से डेटा हटाएँ।",
      network: "इंटरनेट से नहीं जुड़ पाए। इंटरनेट देखकर फिर करें।", unknown: "अभी नहीं हो पाया। थोड़ी देर बाद करें।",
    },
  },
  hinglish: {
    passwordHint: "Kam se kam 6 akshar ya ank", forgot: "Password bhool gayi?", forgotTitle: "Naya password banayein",
    forgotHelp: "Apna email likhein. Hum ek link bhejenge.", send: "Link bhejein",
    resetSent: (e) => `Agar ${e} ka account hai, to link bhej diya hai. Email kholkar us par tap karein.`, backToSignIn: "Sign in par wapas",
    checkTitle: "Apna email dekhein", checkHelp: (e) => `${e} par ek link bheja hai. Us par tap karein, phir yahan wapas aayein. Na mile to spam bhi dekhein.`,
    confirmed: "Maine tap kar diya", resend: "Email phir bhejein", resent: "Email phir bhej diya.",
    newTitle: "Naya password likhein", newPassword: "Naya password", saveNew: "Password save karein", openLogin: "Sign in karein ya account banayein",
    steps: ["Apna naam likhein.", "Apna email likhein.", "Ek password sochkar likhein, aur use yaad rakhein.", "Account banayein dabayein. Agar email mein link aaye, to us par tap karein."],
    guideTitle: "Account aise banayein", listen: "Sunein", makeOne: "Is email se naya account banayein",
    timedOut: "Aapne kai din app nahi khola, isliye phir se sign in karein. Aapka data isi phone par surakshit hai.",
    noAccounts: "Yahan account chaalu nahi hain. Sab kuch isi phone par rahega.",
    err: {
      bad_login: "Email ya password sahi nahi hai. Nayi hain to pehle account banayein.", not_confirmed: "Pehle email mein aaye link par tap karein.",
      exists: "Is email ka account pehle se hai. Sign in karein.", weak: "Password kam se kam 6 akshar ka rakhein, jise koi aasani se na pehchane.",
      bad_email: "Yeh email sahi nahi lagta.", no_email_sent: "Email nahi bheja ja saka. Abhi bina account ke shuru karein.",
      too_many: "Bahut baar koshish hui. Thodi der baad karein.", closed: "Abhi naye account band hain. Apne supervisor se poochein.",
      link_expired: "Yeh link purana ho gaya. Naya link mangwayein.",
      other_worker: "Is phone par doosri worker ka data hai. Pehle woh sign in karke sync karein, phir is phone se data hatayein.",
      network: "Internet se nahi jud paye. Internet dekhkar phir karein.", unknown: "Abhi nahi ho paya. Thodi der baad karein.",
    },
  },
  en: {
    passwordHint: "At least 6 letters or numbers", forgot: "Forgot password?", forgotTitle: "Make a new password",
    forgotHelp: "Write your email. We will send you a link.", send: "Send link",
    resetSent: (e) => `If ${e} has an account, a link is on its way. Open the email and tap it.`, backToSignIn: "Back to sign in",
    checkTitle: "Check your email", checkHelp: (e) => `We sent a link to ${e}. Tap it, then come back here. If it is not there, look in spam.`,
    confirmed: "I have tapped it", resend: "Send the email again", resent: "The email was sent again.",
    newTitle: "Write a new password", newPassword: "New password", saveNew: "Save password", openLogin: "Sign in or create an account",
    steps: ["Write your name.", "Write your email.", "Choose a password and remember it.", "Press Create account. If a link comes to your email, tap it."],
    guideTitle: "How to make an account", listen: "Listen", makeOne: "Create a new account with this email",
    timedOut: "You have not opened the app for many days, so please sign in again. Your data is safe on this phone.",
    noAccounts: "Accounts are not switched on here. Everything stays on this phone.",
    err: {
      bad_login: "The email or password is not correct. If you are new, create an account first.", not_confirmed: "First tap the link we sent to your email.",
      exists: "This email already has an account. Please sign in.", weak: "Use at least 6 characters that are not easy to guess.",
      bad_email: "This email does not look right.", no_email_sent: "The email could not be sent. You can start without an account for now.",
      too_many: "Too many tries. Please wait a little.", closed: "New accounts are closed right now. Ask your supervisor.",
      link_expired: "This link is too old. Ask for a new one.",
      other_worker: "This phone holds another worker's data. They must sign in and sync first, then remove it from this phone.",
      network: "Could not connect. Check your internet and try again.", unknown: "That did not work. Please try again later.",
    },
  },
  mr: {
    passwordHint: "किमान 6 अक्षरे किंवा अंक", forgot: "पासवर्ड विसरलात?", forgotTitle: "नवीन पासवर्ड तयार करा",
    forgotHelp: "तुमचा ईमेल लिहा. आम्ही एक लिंक पाठवू.", send: "लिंक पाठवा",
    resetSent: (e) => `${e} चे खाते असेल, तर लिंक पाठवली आहे. ईमेल उघडून त्यावर टॅप करा.`, backToSignIn: "साइन इनकडे परत",
    checkTitle: "तुमचा ईमेल पाहा", checkHelp: (e) => `${e} वर एक लिंक पाठवली आहे. त्यावर टॅप करा, मग येथे परत या. नसेल तर स्पॅमही पाहा.`,
    confirmed: "मी टॅप केले", resend: "ईमेल पुन्हा पाठवा", resent: "ईमेल पुन्हा पाठवला.",
    newTitle: "नवीन पासवर्ड लिहा", newPassword: "नवीन पासवर्ड", saveNew: "पासवर्ड जतन करा", openLogin: "साइन इन करा किंवा खाते तयार करा",
    steps: ["तुमचे नाव लिहा.", "तुमचा ईमेल लिहा.", "एक पासवर्ड ठरवून लिहा आणि तो लक्षात ठेवा.", "खाते तयार करा दाबा. ईमेलमध्ये लिंक आली, तर त्यावर टॅप करा."],
    guideTitle: "खाते असे तयार करा", listen: "ऐका", makeOne: "या ईमेलने नवीन खाते तयार करा",
    timedOut: "तुम्ही बरेच दिवस ॲप उघडले नाही, म्हणून पुन्हा साइन इन करा. तुमचा डेटा याच फोनवर सुरक्षित आहे.",
    noAccounts: "येथे खाती सुरू नाहीत. सर्व काही याच फोनवर राहील.",
    err: {
      bad_login: "ईमेल किंवा पासवर्ड बरोबर नाही. नवीन असाल तर आधी खाते तयार करा.", not_confirmed: "आधी ईमेलमधील लिंकवर टॅप करा.",
      exists: "या ईमेलचे खाते आधीच आहे. साइन इन करा.", weak: "सहज ओळखता न येणारा किमान 6 अक्षरांचा पासवर्ड ठेवा.",
      bad_email: "हा ईमेल बरोबर वाटत नाही.", no_email_sent: "ईमेल पाठवता आला नाही. सध्या खात्याशिवाय सुरू करा.",
      too_many: "खूप वेळा प्रयत्न झाला. थोड्या वेळाने करा.", closed: "सध्या नवीन खाती बंद आहेत. तुमच्या पर्यवेक्षकांना विचारा.",
      link_expired: "ही लिंक जुनी झाली. नवीन लिंक मागवा.",
      other_worker: "या फोनवर दुसऱ्या कार्यकर्तीचा डेटा आहे. आधी त्यांनी साइन इन करून सिंक करावे, मग या फोनवरील डेटा हटवावा.",
      network: "इंटरनेटशी जोडता आले नाही. इंटरनेट तपासून पुन्हा करा.", unknown: "आत्ता झाले नाही. थोड्या वेळाने करा.",
    },
  },
  kn: {
    passwordHint: "ಕನಿಷ್ಠ 6 ಅಕ್ಷರ ಅಥವಾ ಅಂಕಿ", forgot: "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?", forgotTitle: "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ",
    forgotHelp: "ನಿಮ್ಮ ಇಮೇಲ್ ಬರೆಯಿರಿ. ನಾವು ಒಂದು ಲಿಂಕ್ ಕಳುಹಿಸುತ್ತೇವೆ.", send: "ಲಿಂಕ್ ಕಳುಹಿಸಿ",
    resetSent: (e) => `${e} ಗೆ ಖಾತೆ ಇದ್ದರೆ, ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗಿದೆ. ಇಮೇಲ್ ತೆರೆದು ಅದರ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.`, backToSignIn: "ಸೈನ್ ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ",
    checkTitle: "ನಿಮ್ಮ ಇಮೇಲ್ ನೋಡಿ", checkHelp: (e) => `${e} ಗೆ ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದೇವೆ. ಅದರ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ, ನಂತರ ಇಲ್ಲಿಗೆ ಬನ್ನಿ. ಸಿಗದಿದ್ದರೆ ಸ್ಪ್ಯಾಮ್ ಕೂಡ ನೋಡಿ.`,
    confirmed: "ನಾನು ಟ್ಯಾಪ್ ಮಾಡಿದ್ದೇನೆ", resend: "ಇಮೇಲ್ ಮತ್ತೆ ಕಳುಹಿಸಿ", resent: "ಇಮೇಲ್ ಮತ್ತೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
    newTitle: "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಬರೆಯಿರಿ", newPassword: "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್", saveNew: "ಪಾಸ್‌ವರ್ಡ್ ಉಳಿಸಿ", openLogin: "ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ಖಾತೆ ರಚಿಸಿ",
    steps: ["ನಿಮ್ಮ ಹೆಸರು ಬರೆಯಿರಿ.", "ನಿಮ್ಮ ಇಮೇಲ್ ಬರೆಯಿರಿ.", "ಒಂದು ಪಾಸ್‌ವರ್ಡ್ ಆರಿಸಿ ಬರೆಯಿರಿ, ಅದನ್ನು ನೆನಪಿಡಿ.", "ಖಾತೆ ರಚಿಸಿ ಒತ್ತಿ. ಇಮೇಲ್‌ಗೆ ಲಿಂಕ್ ಬಂದರೆ, ಅದರ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ."],
    guideTitle: "ಖಾತೆ ರಚಿಸುವುದು ಹೀಗೆ", listen: "ಕೇಳಿ", makeOne: "ಈ ಇಮೇಲ್‌ನಿಂದ ಹೊಸ ಖಾತೆ ರಚಿಸಿ",
    timedOut: "ನೀವು ಹಲವು ದಿನ ಆ್ಯಪ್ ತೆರೆದಿಲ್ಲ, ಆದ್ದರಿಂದ ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ. ನಿಮ್ಮ ಡೇಟಾ ಈ ಫೋನ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
    noAccounts: "ಇಲ್ಲಿ ಖಾತೆಗಳು ಚಾಲನೆಯಲ್ಲಿಲ್ಲ. ಎಲ್ಲವೂ ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ.",
    err: {
      bad_login: "ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಸರಿಯಿಲ್ಲ. ಹೊಸಬರಾದರೆ ಮೊದಲು ಖಾತೆ ರಚಿಸಿ.", not_confirmed: "ಮೊದಲು ಇಮೇಲ್‌ನಲ್ಲಿ ಬಂದ ಲಿಂಕ್ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.",
      exists: "ಈ ಇಮೇಲ್‌ಗೆ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ. ಸೈನ್ ಇನ್ ಮಾಡಿ.", weak: "ಸುಲಭವಾಗಿ ಊಹಿಸಲಾಗದ ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳ ಪಾಸ್‌ವರ್ಡ್ ಇಡಿ.",
      bad_email: "ಈ ಇಮೇಲ್ ಸರಿ ಕಾಣುತ್ತಿಲ್ಲ.", no_email_sent: "ಇಮೇಲ್ ಕಳುಹಿಸಲು ಆಗಲಿಲ್ಲ. ಸದ್ಯಕ್ಕೆ ಖಾತೆ ಇಲ್ಲದೆ ಪ್ರಾರಂಭಿಸಿ.",
      too_many: "ಹಲವು ಬಾರಿ ಪ್ರಯತ್ನಿಸಲಾಗಿದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮಾಡಿ.", closed: "ಸದ್ಯ ಹೊಸ ಖಾತೆಗಳು ಮುಚ್ಚಿವೆ. ನಿಮ್ಮ ಮೇಲ್ವಿಚಾರಕರನ್ನು ಕೇಳಿ.",
      link_expired: "ಈ ಲಿಂಕ್ ಹಳೆಯದಾಗಿದೆ. ಹೊಸ ಲಿಂಕ್ ಕೇಳಿ.",
      other_worker: "ಈ ಫೋನ್‌ನಲ್ಲಿ ಬೇರೆ ಕಾರ್ಯಕರ್ತೆಯ ಡೇಟಾ ಇದೆ. ಮೊದಲು ಅವರು ಸೈನ್ ಇನ್ ಮಾಡಿ ಸಿಂಕ್ ಮಾಡಲಿ, ನಂತರ ಈ ಫೋನ್‌ನಿಂದ ಡೇಟಾ ತೆಗೆಯಲಿ.",
      network: "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಆಗಲಿಲ್ಲ. ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಮಾಡಿ.", unknown: "ಈಗ ಆಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮಾಡಿ.",
    },
  },
};
export const authCopy = (lang: AppLang): AuthCopy => langPick(COPY, lang);

/** Supabase's answer as one of ours. Anything unexpected is "unknown", never "wrong password". */
export function authErrorOf(error: { code?: string; status?: number; message?: string; name?: string }): AuthErrorCode {
  switch (error.code) {
    case "invalid_credentials": return "bad_login";
    case "email_not_confirmed": return "not_confirmed";
    case "user_already_exists":
    case "email_exists": return "exists";
    case "weak_password":
    case "same_password": return "weak";
    case "email_address_invalid":
    case "validation_failed": return "bad_email";
    case "email_address_not_authorized": return "no_email_sent";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return "too_many";
    case "signup_disabled":
    case "email_provider_disabled": return "closed";
    case "otp_expired":
    case "session_not_found": return "link_expired";
  }
  const said = error.message ?? "";
  if (/not confirmed/i.test(said)) return "not_confirmed";
  if (/sending .*email/i.test(said)) return "no_email_sent";
  if (/invalid.*credentials/i.test(said)) return "bad_login";
  if (error.status === 429) return "too_many";
  if (!error.status || error.name === "AuthRetryableFetchError") return "network";
  return "unknown";
}
