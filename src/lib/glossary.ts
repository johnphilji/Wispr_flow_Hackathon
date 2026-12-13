/** glossary.ts – What health words and schemes mean. Meanings only: no limits, no advice. */

import type { AppLang } from "./lang";
import { langPick } from "./lang";

export interface GlossaryTerm {
  term: string;
  /** Other ways it is written or heard. */
  also: string;
  full: string;
  /** A government scheme, shown on its own tab. */
  scheme?: true;
  means: { hi: string; hinglish: string; en: string; mr: string; kn: string };
}

const t = (term: string, also: string, full: string, hi: string, hinglish: string, en: string, mr: string, kn: string): GlossaryTerm => ({
  term, also, full, means: { hi, hinglish, en, mr, kn },
});

export const GLOSSARY: GlossaryTerm[] = [
  t("ANC", "एएनसी ए एन सी antenatal checkup", "Antenatal care", "गर्भावस्था के दौरान होने वाली जाँच।", "Pregnancy ke dauran hone wali jaanch.", "Check-ups during pregnancy.", "गरोदरपणात होणारी तपासणी.", "ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಮಾಡುವ ತಪಾಸಣೆ."),
  t("PNC", "पीएनसी पी एन सी postnatal", "Postnatal care", "प्रसव के बाद माँ और बच्चे की देखभाल।", "Delivery ke baad maa aur bachche ki dekhbhal.", "Care of mother and baby after delivery.", "प्रसूतीनंतर आई आणि बाळाची काळजी.", "ಹೆರಿಗೆಯ ನಂತರ ತಾಯಿ ಮತ್ತು ಮಗುವಿನ ಆರೈಕೆ."),
  t("LMP", "एलएमपी एल एम पी last period", "Last menstrual period", "आख़िरी माहवारी का पहला दिन।", "Aakhri mahwari ka pehla din.", "The first day of the last period.", "शेवटच्या मासिक पाळीचा पहिला दिवस.", "ಕೊನೆಯ ಮುಟ್ಟಿನ ಮೊದಲ ದಿನ."),
  t("EDD", "ईडीडी ई डी डी delivery date due date", "Expected date of delivery", "प्रसव की अनुमानित तारीख़।", "Delivery ki anumanit tareekh.", "The date the baby is expected.", "प्रसूतीची अपेक्षित तारीख.", "ಹೆರಿಗೆಯ ನಿರೀಕ್ಷಿತ ದಿನಾಂಕ."),
  t("BP", "बीपी बी पी blood pressure", "Blood pressure", "नसों में ख़ून का दबाव। इसमें दो संख्याएँ होती हैं।", "Nason mein khoon ka dabav. Ismein do number hote hain.", "The pressure of blood in the vessels, written as two numbers.", "रक्तवाहिन्यांतील रक्ताचा दाब. यात दोन आकडे असतात.", "ರಕ್ತನಾಳಗಳಲ್ಲಿನ ರಕ್ತದ ಒತ್ತಡ. ಇದರಲ್ಲಿ ಎರಡು ಸಂಖ್ಯೆಗಳಿರುತ್ತವೆ."),
  t("Hb", "hemoglobin haemoglobin एचबी हीमोग्लोबिन हिमोग्लोबिन", "Haemoglobin", "ख़ून का वह हिस्सा जो शरीर में ऑक्सीजन पहुँचाता है।", "Khoon ka woh hissa jo shareer mein oxygen pahunchata hai.", "The part of blood that carries oxygen.", "शरीरात ऑक्सिजन पोहोचवणारा रक्तातील घटक.", "ದೇಹಕ್ಕೆ ಆಮ್ಲಜನಕ ಸಾಗಿಸುವ ರಕ್ತದ ಭಾಗ."),
  t("IFA", "आईएफए आयएफए iron folic", "Iron and folic acid", "आयरन और फ़ोलिक एसिड की गोली।", "Iron aur folic acid ki goli.", "Tablets with iron and folic acid.", "लोह आणि फॉलिक ॲसिडची गोळी.", "ಕಬ್ಬಿಣ ಮತ್ತು ಫೋಲಿಕ್ ಆಮ್ಲದ ಮಾತ್ರೆ."),
  t("Td", "tt tetanus टीडी टीटी टिटनेस", "Tetanus and adult diphtheria vaccine", "टिटनेस और डिप्थीरिया से बचाव का टीका।", "Tetanus aur diphtheria se bachav ka teeka.", "A vaccine against tetanus and diphtheria.", "धनुर्वात आणि घटसर्प यांपासून संरक्षण देणारी लस.", "ಧನುರ್ವಾಯು ಮತ್ತು ಡಿಫ್ತೀರಿಯಾ ವಿರುದ್ಧದ ಲಸಿಕೆ."),
  t("HBNC", "एचबीएनसी newborn visit", "Home based newborn care", "नवजात शिशु की देखभाल के लिए तय दिनों पर घर के दौरे।", "Navjaat ki dekhbhal ke liye tay dinon par ghar ke daure.", "Home visits on set days to care for a newborn.", "नवजात बाळाच्या काळजीसाठी ठरलेल्या दिवशी घरभेटी.", "ನವಜಾತ ಶಿಶುವಿನ ಆರೈಕೆಗಾಗಿ ನಿಗದಿತ ದಿನಗಳ ಮನೆ ಭೇಟಿ."),
  t("HBYC", "एचबीवाईसी young child", "Home based care for young child", "छोटे बच्चों के पोषण और विकास के लिए घर के दौरे।", "Chhote bachchon ke poshan aur vikas ke liye ghar ke daure.", "Home visits for a young child's nutrition and growth.", "लहान मुलांच्या पोषण आणि वाढीसाठी घरभेटी.", "ಚಿಕ್ಕ ಮಕ್ಕಳ ಪೋಷಣೆ ಮತ್ತು ಬೆಳವಣಿಗೆಗಾಗಿ ಮನೆ ಭೇಟಿ."),
  t("MUAC", "एमयूएसी मुआक arm tape", "Mid-upper arm circumference", "बाँह के बीच का नाप। इससे बच्चे का पोषण देखा जाता है।", "Baanh ke beech ka naap. Isse bachche ka poshan dekha jata hai.", "The measurement around the upper arm, used to check a child's nutrition.", "दंडाच्या मध्यभागाचे माप. यावरून मुलाचे पोषण पाहतात.", "ತೋಳಿನ ಮಧ್ಯಭಾಗದ ಸುತ್ತಳತೆ. ಇದರಿಂದ ಮಗುವಿನ ಪೋಷಣೆ ನೋಡುತ್ತಾರೆ."),
  t("ORS", "ओआरएस ओ आर एस", "Oral rehydration salts", "दस्त में शरीर के पानी और नमक की कमी पूरी करने वाला घोल।", "Dast mein shareer ke paani aur namak ki kami poori karne wala ghol.", "A drink that replaces water and salts lost in diarrhoea.", "जुलाबात शरीरातील पाणी आणि क्षार भरून काढणारे द्रावण.", "ಭೇದಿಯಲ್ಲಿ ಕಳೆದುಹೋದ ನೀರು ಮತ್ತು ಲವಣವನ್ನು ತುಂಬುವ ದ್ರಾವಣ."),
  t("NCD", "एनसीडी", "Non-communicable disease", "ऐसी बीमारी जो एक से दूसरे को नहीं लगती, जैसे शुगर।", "Aisi bimari jo ek se doosre ko nahi lagti, jaise sugar.", "A disease that does not spread between people, such as diabetes.", "एकाकडून दुसऱ्याला न होणारा आजार, जसे मधुमेह.", "ಒಬ್ಬರಿಂದ ಇನ್ನೊಬ್ಬರಿಗೆ ಹರಡದ ಕಾಯಿಲೆ, ಉದಾಹರಣೆಗೆ ಮಧುಮೇಹ."),
  t("CBAC", "सीबैक सीबीएसी checklist", "Community based assessment checklist", "एनसीडी के जोखिम के बारे में पूछने का फ़ॉर्म।", "NCD ke jokhim ke baare mein poochne ka form.", "The form used to ask about the risk of NCDs.", "एनसीडीच्या धोक्याबद्दल विचारण्याचा फॉर्म.", "ಎನ್‌ಸಿಡಿ ಅಪಾಯದ ಬಗ್ಗೆ ಕೇಳುವ ನಮೂನೆ."),
  t("ANM", "एएनएम ए एन एम nurse", "Auxiliary nurse midwife", "उपकेंद्र की नर्स, जो आशा के साथ काम करती हैं।", "Sub-centre ki nurse, jinke saath ASHA kaam karti hain.", "The nurse at the sub-centre who works with the ASHA.", "उपकेंद्रातील परिचारिका, ज्या आशासोबत काम करतात.", "ಉಪಕೇಂದ್ರದ ನರ್ಸ್, ಆಶಾ ಜೊತೆ ಕೆಲಸ ಮಾಡುತ್ತಾರೆ."),
  t("PHC", "पीएचसी पी एच सी hospital", "Primary health centre", "गाँवों के लिए सरकारी प्राथमिक स्वास्थ्य केंद्र।", "Gaon ke liye sarkari prathmik swasthya kendra.", "The government health centre serving a group of villages.", "गावांसाठी सरकारी प्राथमिक आरोग्य केंद्र.", "ಹಳ್ಳಿಗಳಿಗಾಗಿ ಸರ್ಕಾರಿ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ."),
  t("Anaemia", "khoon ki kami खून की कमी रक्ताल्पता anemia", "Low haemoglobin", "ख़ून में हीमोग्लोबिन कम होना।", "Khoon mein hemoglobin kam hona.", "Too little haemoglobin in the blood.", "रक्तात हिमोग्लोबिन कमी असणे.", "ರಕ್ತದಲ್ಲಿ ಹಿಮೋಗ್ಲೋಬಿನ್ ಕಡಿಮೆ ಇರುವುದು."),
  t("Pre-eclampsia", "preeclampsia प्रीक्लेम्पसिया", "High BP illness in pregnancy", "गर्भावस्था में बीपी बढ़ने की गंभीर बीमारी। डॉक्टर ही इसकी पहचान करते हैं।", "Pregnancy mein BP badhne ki gambhir bimari. Doctor hi iski pehchaan karte hain.", "A serious illness with high BP in pregnancy. Only a doctor can confirm it.", "गरोदरपणात बीपी वाढण्याचा गंभीर आजार. डॉक्टरच निदान करतात.", "ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಬಿಪಿ ಹೆಚ್ಚಾಗುವ ಗಂಭೀರ ಕಾಯಿಲೆ. ವೈದ್ಯರೇ ಇದನ್ನು ಖಚಿತಪಡಿಸುತ್ತಾರೆ."),
  t("Hypothermia", "thanda padna ठंडा पड़ना", "Baby's body too cold", "बच्चे का शरीर बहुत ठंडा पड़ जाना।", "Bachche ka shareer bahut thanda pad jana.", "When a baby's body becomes too cold.", "बाळाचे शरीर खूप थंड पडणे.", "ಮಗುವಿನ ದೇಹ ತುಂಬಾ ತಣ್ಣಗಾಗುವುದು."),
  t("Jaundice", "peeliya piliya पीलिया कावीळ ಕಾಮಾಲೆ", "Yellow eyes or skin", "आँखों या त्वचा का पीला दिखना।", "Aankhon ya twacha ka peela dikhna.", "Eyes or skin looking yellow.", "डोळे किंवा त्वचा पिवळी दिसणे.", "ಕಣ್ಣು ಅಥವಾ ಚರ್ಮ ಹಳದಿಯಾಗಿ ಕಾಣುವುದು."),
  t("Fever", "bukhar bukhaar बुखार ज्वर ताप ಜ್ವರ", "Raised body temperature", "शरीर का तापमान सामान्य से ज़्यादा होना।", "Shareer ka tapmaan samanya se zyada hona.", "A body temperature higher than normal.", "शरीराचे तापमान नेहमीपेक्षा जास्त असणे.", "ದೇಹದ ಉಷ್ಣತೆ ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚಾಗುವುದು."),
  t("TB", "tuberculosis टीबी क्षयरोग ಕ್ಷಯ", "Tuberculosis", "एक संक्रामक बीमारी, जो ज़्यादातर फेफड़ों में होती है। सरकारी केंद्र पर जाँच और इलाज मुफ़्त है।", "Ek sankramak bimari, jo zyadatar phephdon mein hoti hai. Sarkari kendra par jaanch aur ilaaj muft hai.", "An infection, mostly of the lungs. Testing and treatment are free at government centres.", "एक संसर्गजन्य आजार, बहुतेक फुफ्फुसांत होतो. सरकारी केंद्रात तपासणी व उपचार मोफत आहेत.", "ಹೆಚ್ಚಾಗಿ ಶ್ವಾಸಕೋಶದಲ್ಲಿ ಬರುವ ಸೋಂಕು. ಸರ್ಕಾರಿ ಕೇಂದ್ರದಲ್ಲಿ ಪರೀಕ್ಷೆ ಮತ್ತು ಚಿಕಿತ್ಸೆ ಉಚಿತ."),
  t("Diabetes", "sugar shugar madhumeh शुगर मधुमेह डायबिटीज ಮಧುಮೇಹ", "High blood sugar illness", "ऐसी बीमारी जिसमें ख़ून में शक्कर ज़्यादा रहती है।", "Aisi bimari jismein khoon mein shakkar zyada rehti hai.", "An illness in which blood sugar stays high.", "रक्तातील साखर जास्त राहण्याचा आजार.", "ರಕ್ತದಲ್ಲಿ ಸಕ್ಕರೆ ಹೆಚ್ಚಾಗಿರುವ ಕಾಯಿಲೆ."),
  t("Malaria", "मलेरिया हिवताप ಮಲೇರಿಯಾ", "Fever spread by mosquitoes", "मच्छर से फैलने वाली बुखार की बीमारी। ख़ून की जाँच से पता चलता है।", "Machhar se phailne wali bukhar ki bimari. Khoon ki jaanch se pata chalta hai.", "A fever illness spread by mosquitoes. A blood test shows it.", "डासांमुळे पसरणारा तापाचा आजार. रक्त तपासणीतून कळते.", "ಸೊಳ್ಳೆಯಿಂದ ಹರಡುವ ಜ್ವರದ ಕಾಯಿಲೆ. ರಕ್ತ ಪರೀಕ್ಷೆಯಿಂದ ತಿಳಿಯುತ್ತದೆ."),
  t("VHSND", "वीएचएसएनडी village health day", "Village Health, Sanitation and Nutrition Day", "गाँव का मासिक स्वास्थ्य और पोषण दिवस।", "Gaon ka masik swasthya aur poshan divas.", "The monthly health and nutrition day in the village.", "गावातील मासिक आरोग्य व पोषण दिवस.", "ಹಳ್ಳಿಯ ಮಾಸಿಕ ಆರೋಗ್ಯ ಮತ್ತು ಪೋಷಣೆ ದಿನ."),
  { ...t("JSY", "जेएसवाई जननी सुरक्षा", "Janani Suraksha Yojana", "सरकारी या मान्य अस्पताल में प्रसव पर पात्र माँ को नकद सहायता। राशि और पात्रता राज्य के अनुसार है।", "Sarkari ya manya aspatal mein delivery par patra maa ko nakad sahayata. Rashi aur patrata rajya ke anusar hai.", "Cash help for eligible mothers who deliver in a government or approved hospital. Amount and eligibility depend on the state.", "सरकारी किंवा मान्य रुग्णालयात प्रसूती झाल्यास पात्र आईला रोख मदत. रक्कम व पात्रता राज्यानुसार असते.", "ಸರ್ಕಾರಿ ಅಥವಾ ಮಾನ್ಯ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಹೆರಿಗೆಯಾದ ಅರ್ಹ ತಾಯಿಗೆ ನಗದು ಸಹಾಯ. ಮೊತ್ತ ಮತ್ತು ಅರ್ಹತೆ ರಾಜ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಇರುತ್ತದೆ."), scheme: true },
  { ...t("JSSK", "जेएसएसके जननी शिशु", "Janani Shishu Suraksha Karyakram", "सरकारी अस्पताल में माँ और बीमार शिशु के लिए मुफ़्त प्रसव, जाँच, खाना और गाड़ी।", "Sarkari aspatal mein maa aur bimar shishu ke liye muft delivery, jaanch, khana aur gaadi.", "Free delivery, tests, food and transport at government hospitals for mothers and sick infants.", "सरकारी रुग्णालयात आई व आजारी बाळासाठी मोफत प्रसूती, तपासणी, जेवण आणि वाहन.", "ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ತಾಯಿ ಮತ್ತು ಅನಾರೋಗ್ಯದ ಶಿಶುವಿಗೆ ಉಚಿತ ಹೆರಿಗೆ, ಪರೀಕ್ಷೆ, ಊಟ ಮತ್ತು ವಾಹನ."), scheme: true },
  { ...t("PMSMA", "पीएमएसएमए surakshit matritva", "Pradhan Mantri Surakshit Matritva Abhiyan", "हर महीने की 9 तारीख़ को सरकारी केंद्र पर गर्भवती महिलाओं की मुफ़्त जाँच।", "Har mahine ki 9 tareekh ko sarkari kendra par garbhvati mahilaon ki muft jaanch.", "Free pregnancy check-ups at government centres on the 9th of every month.", "दर महिन्याच्या 9 तारखेला सरकारी केंद्रात गरोदर महिलांची मोफत तपासणी.", "ಪ್ರತಿ ತಿಂಗಳ 9ರಂದು ಸರ್ಕಾರಿ ಕೇಂದ್ರದಲ್ಲಿ ಗರ್ಭಿಣಿಯರಿಗೆ ಉಚಿತ ತಪಾಸಣೆ."), scheme: true },
  { ...t("PM-JAY", "ayushman आयुष्मान pmjay", "Ayushman Bharat PM-JAY", "पात्र परिवारों के लिए सूचीबद्ध अस्पताल में भर्ती का मुफ़्त इलाज। पात्रता अस्पताल या CSC पर जाँचें।", "Patra parivaron ke liye soochibaddh aspatal mein bharti ka muft ilaaj. Patrata aspatal ya CSC par jaanchein.", "Free in-patient treatment at listed hospitals for eligible families. Check eligibility at the hospital or a CSC.", "पात्र कुटुंबांसाठी यादीतील रुग्णालयात दाखल झाल्यास मोफत उपचार. पात्रता रुग्णालयात किंवा CSC वर तपासा.", "ಅರ್ಹ ಕುಟುಂಬಗಳಿಗೆ ಪಟ್ಟಿಯಲ್ಲಿರುವ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಒಳರೋಗಿ ಚಿಕಿತ್ಸೆ ಉಚಿತ. ಅರ್ಹತೆಯನ್ನು ಆಸ್ಪತ್ರೆ ಅಥವಾ CSC ಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ."), scheme: true },
  { ...t("Nikshay Poshan", "निक्षय nikshay", "Nikshay Poshan Yojana", "इलाज करा रहे दर्ज टीबी मरीज़ों को पोषण के लिए सरकारी मदद।", "Ilaaj kara rahe darj TB mareezon ko poshan ke liye sarkari madad.", "Government nutrition support for registered TB patients on treatment.", "उपचार घेणाऱ्या नोंदणीकृत टीबी रुग्णांना पोषणासाठी सरकारी मदत.", "ಚಿಕಿತ್ಸೆಯಲ್ಲಿರುವ ನೋಂದಾಯಿತ ಕ್ಷಯ ರೋಗಿಗಳಿಗೆ ಪೋಷಣೆಗಾಗಿ ಸರ್ಕಾರಿ ಸಹಾಯ."), scheme: true },
];

const tidy = (s: string) => s.normalize("NFC").toLowerCase().replace(/[।.,!?]/g, " ").replace(/\s+/g, " ").trim();
const ASKING = new Set(
  "what is the meaning of does mean meaning ka ki matlab kya hai hota batao means का की मतलब अर्थ क्या है होता बताओ म्हणजे काय अर्थ सांगा ಎಂದರೆ ಏನು ಅರ್ಥ".split(" ")
);

const keyWords = (s: string) => tidy(s).split(" ").filter((w) => !ASKING.has(w)).join(" ");

/** Exact names first ("BP matlab kya hai"), then anything containing the words. */
export function findTerms(query: string): { hits: GlossaryTerm[]; exact: boolean } {
  const q = keyWords(query);
  if (!q) return { hits: GLOSSARY, exact: false };
  const joined = q.replace(/ /g, "");
  const exact = GLOSSARY.filter((g) => g.term.toLowerCase() === joined || g.full.toLowerCase() === q || tidy(g.also).split(" ").includes(joined));
  if (exact.length === 1) return { hits: exact, exact: true };
  return { hits: GLOSSARY.filter((g) => keyWords(`${g.term} ${g.full} ${g.also} ${Object.values(g.means).join(" ")}`).includes(q)), exact: false };
}

export const meaning = (g: GlossaryTerm, lang: AppLang) => langPick(g.means, lang);
