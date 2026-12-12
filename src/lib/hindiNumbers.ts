/**
 * hindiNumbers.ts – Best-effort parser for Hindi number words (1–100)
 * in Roman and Devanagari scripts, ordinals (1–9), and Devanagari digits.
 */

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

/** Convert Devanagari digits ०-९ to ASCII 0-9 (1-to-1 character length). */
export function convertDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

/** Cardinal numbers 1–100 in Roman, Devanagari, and English */
export const HINDI_NUMBER_WORDS: Record<string, number> = {
  // 1–10
  ek: 1, "एक": 1, one: 1,
  do: 2, "दो": 2, two: 2,
  teen: 3, tin: 3, "तीन": 3, three: 3,
  char: 4, chaar: 4, "चार": 4, four: 4,
  paanch: 5, panch: 5, "पांच": 5, "पाँच": 5, five: 5,
  chhe: 6, che: 6, chhah: 6, "छह": 6, "छः": 6, six: 6,
  saat: 7, sat: 7, "सात": 7, seven: 7,
  aath: 8, ath: 8, "आठ": 8, eight: 8,
  nau: 9, nav: 9, "नौ": 9, nine: 9,
  das: 10, "दस": 10, ten: 10,

  // 11–20
  gyarah: 11, gyara: 11, "ग्यारह": 11, eleven: 11,
  barah: 12, baarah: 12, "बारह": 12, twelve: 12,
  terah: 13, tera: 13, "तेरह": 13, thirteen: 13,
  chaudah: 14, chaudha: 14, "चौदह": 14, fourteen: 14,
  pandrah: 15, pandra: 15, "पंद्रह": 15, "पन्द्रह": 15, fifteen: 15,
  solah: 16, sola: 16, "सोलह": 16, sixteen: 16,
  satrah: 17, satra: 17, "सत्रह": 17, seventeen: 17,
  atharah: 18, attharah: 18, "अठारह": 18, eighteen: 18,
  unnis: 19, unnees: 19, "उन्नीस": 19, nineteen: 19,
  bees: 20, bis: 20, "बीस": 20, twenty: 20,

  // 21–30
  ikkees: 21, ikkis: 21, "इक्कीस": 21,
  baais: 22, bayis: 22, "बाईस": 22,
  teis: 23, teyis: 23, "तेईस": 23,
  chaubis: 24, chobis: 24, "चौबीस": 24,
  pachis: 25, pachchis: 25, "पच्चीस": 25,
  chhabbis: 26, chabbis: 26, "छब्बीस": 26,
  sattais: 27, satais: 27, "सत्ताईस": 27,
  atthais: 28, athais: 28, "अट्ठाईस": 28,
  untis: 29, untees: 29, "उनतीस": 29,
  tees: 30, tis: 30, "तीस": 30, thirty: 30,

  // 31–40
  ikatis: 31, iktis: 31, "इकतीस": 31,
  battis: 32, batis: 32, "बत्तीस": 32,
  taintis: 33, tentis: 33, "तैंतीस": 33,
  chautis: 34, chauntis: 34, "चौंतीस": 34,
  paintis: 35, pentis: 35, "पैंतीस": 35,
  chhattis: 36, chatis: 36, "छत्तीस": 36,
  saintis: 37, sentis: 37, "सैंतीस": 37,
  adtis: 38, artis: 38, "अड़तीस": 38,
  untalis: 39, untaalis: 39, "उनतालीस": 39,
  chalis: 40, chaalis: 40, chalees: 40, "चालीस": 40, forty: 40,

  // 41–50
  iktalis: 41, iktaalis: 41, "इकतालीस": 41,
  bayalis: 42, biyalis: 42, "बयालीस": 42,
  taintalis: 43, tentalis: 43, "तैंतालीस": 43,
  chavalis: 44, chauwalis: 44, "चवालीस": 44,
  paintalis: 45, pentalis: 45, "पैंतालीस": 45,
  chhiyalis: 46, chiyalis: 46, "छियालीस": 46,
  saintalis: 47, sentalis: 47, "सैंतालीस": 47,
  adtalis: 48, artalis: 48, adtaalis: 48, "अड़तालीस": 48,
  unchas: 49, unchaas: 49, "उनचास": 49,
  pachaas: 50, pachas: 50, "पचास": 50, fifty: 50,

  // 51–60
  ikyavan: 51, ikavan: 51, "इक्यावन": 51,
  bavan: 52, baavan: 52, "बावन": 52,
  tirpan: 53, trepan: 53, "तिरपन": 53,
  chauvan: 54, chawan: 54, chauwan: 54, "चौवन": 54,
  pachpan: 55, "पचपन": 55,
  chhappan: 56, chappan: 56, "छप्पन": 56,
  sattavan: 57, satavan: 57, "सत्तावन": 57,
  atthavan: 58, athavan: 58, "अट्ठावन": 58,
  unsath: 59, "उनसठ": 59,
  saath: 60, sath: 60, "साठ": 60, sixty: 60,

  // 61–70
  iksath: 61, "इकसठ": 61,
  baasath: 62, basath: 62, "बासठ": 62,
  tirsath: 63, tresath: 63, "तिरसठ": 63,
  chausath: 64, chosath: 64, "चौंसठ": 64,
  painsath: 65, pensath: 65, "पैंसठ": 65,
  chhiyasath: 66, chiyasath: 66, "छियासठ": 66,
  sadsath: 67, sarsath: 67, "सड़सठ": 67,
  adsath: 68, arsath: 68, "अड़सठ": 68,
  unhattar: 69, "उनहत्तर": 69,
  sattar: 70, "सत्तर": 70, seventy: 70,

  // 71–80
  ikhattar: 71, "इकहत्तर": 71,
  bahattar: 72, "बहत्तर": 72,
  tihattar: 73, "तिहत्तर": 73,
  chauhattar: 74, "चौहत्तर": 74,
  pachhattar: 75, "पचहत्तर": 75,
  chhihattar: 76, "छिहत्तर": 76,
  sathattar: 77, satattar: 77, "सतहत्तर": 77,
  athattar: 78, athatar: 78, "अठहत्तर": 78,
  unasi: 79, unaasi: 79, "उनासी": 79,
  assi: 80, aassee: 80, "अस्सी": 80, eighty: 80,

  // 81–90
  ikyasi: 81, ikyassi: 81, "इक्यासी": 81,
  bayasi: 82, biyasi: 82, "बयासी": 82,
  tirasi: 83, tirassi: 83, "तिरासी": 83,
  chaurasi: 84, chorasi: 84, "चौरासी": 84,
  pachasi: 85, pachaasi: 85, "पचासी": 85,
  chhiyasi: 86, chiyasi: 86, "छियासी": 86,
  sattasi: 87, satasi: 87, "सत्तासी": 87,
  atthasi: 88, athasi: 88, "अट्ठासी": 88,
  navasi: 89, nawasi: 89, "नवासी": 89,
  nabbe: 90, navve: 90, "नब्बे": 90, ninety: 90,

  // 91–100
  ikyanbe: 91, ikyanave: 91, "इक्यानबे": 91,
  baanbe: 92, bayanbe: 92, "बानबे": 92,
  tiranbe: 93, "तिरानबे": 93,
  chauranbe: 94, "चौरानबे": 94,
  pachanbe: 95, pachaanbe: 95, "पचानबे": 95,
  chhiyanbe: 96, "छियानबे": 96,
  sattanbe: 97, satanbe: 97, "सत्तानबे": 97,
  atthanbe: 98, athanbe: 98, "अट्ठानबे": 98,
  ninyanbe: 99, ninyanave: 99, "निन्यानबे": 99,
  sau: 100, "सौ": 100, hundred: 100,

  // Spellings the offline Hindi model writes ("…नवे" for 91–99), checked against its vocabulary
  "इक्यानवे": 91, "इक्यानवें": 91, "इकानवे": 91, "बानवे": 92, "बानवें": 92, "बयानवे": 92, baanve: 92, "तिरानवे": 93,
  "चौरानवे": 94, "पंचानवे": 95, "पंचानबे": 95, "पचानवे": 95, "पिचानवे": 95, pachanve: 95, panchanve: 95,
  "छियानवे": 96, "छियानवें": 96, "छानवे": 96, chhiyanve: 96, "सत्तानवे": 97, "सत्तानवें": 97, "सतानवे": 97, sattanve: 97,
  "अट्ठानवे": 98, "अठानवे": 98, "अंठानवे": 98, atthanve: 98, "निन्यानवे": 99, "निन्यानवें": 99, "निन्यान्वे": 99, ninyanve: 99,
  "छे": 6, "अठाईस": 28, "चौवालीस": 44, "पैसठ": 65, "छाछठ": 66, "सरसठ": 67,
};

/** Ordinals 1–9 in Roman, Devanagari, and English */
export const HINDI_ORDINALS: Record<string, number> = {
  pehla: 1, pahla: 1, pehli: 1, "पहला": 1, "पहिला": 1, first: 1, "1st": 1, "1va": 1,
  doosra: 2, dusra: 2, doosri: 2, "दूसरा": 2, second: 2, "2nd": 2, "2ra": 2,
  teesra: 3, tisra: 3, teesri: 3, "तीसरा": 3, third: 3, "3rd": 3, "3ra": 3,
  chautha: 4, chauthi: 4, "चौथा": 4, fourth: 4, "4th": 4, "4tha": 4,
  "पाचवा": 5, "सहावा": 6, sahava: 6, "नववा": 9, navava: 9, "नऊवा": 9,
  paanchva: 5, panchva: 5, paanchvan: 5, panchvan: 5, paanchwa: 5, panchwa: 5,
  "पांचवा": 5, "पाँचवा": 5, "पांचवां": 5, "पाँचवां": 5, "पांचवाँ": 5, "पाँचवाँ": 5,
  fifth: 5, "5th": 5, "5va": 5,
  chhatha: 6, chhata: 6, chhatva: 6, chhatwa: 6, chhathva: 6,
  "छठा": 6, "छठवां": 6, "छटवा": 6, sixth: 6, "6th": 6, "6va": 6,
  saatva: 7, satva: 7, saatvan: 7, satvan: 7, saatwa: 7, satwa: 7,
  "सातवा": 7, "सातवां": 7, "सातवाँ": 7, "सातवीं": 7, seventh: 7, "7th": 7, "7va": 7,
  aathva: 8, athva: 8, aathvan: 8, athvan: 8, aathwa: 8, athwa: 8,
  "आठवा": 8, "आठवां": 8, "आठवाँ": 8, eighth: 8, "8th": 8, "8va": 8,
  nauva: 9, navva: 9, nauvan: 9, navvan: 9, nauwa: 9, navwa: 9,
  "नौवा": 9, "नौवां": 9, "नौवाँ": 9, ninth: 9, "9th": 9, "9va": 9,
};

/** "fifty four", "one hundred twenty", "ek sau chaalis": regex alternation, no capture groups. */
const TENS = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";
const ONES = "one|two|three|four|five|six|seven|eight|nine";
const BELOW_100 = Object.keys(HINDI_NUMBER_WORDS)
  .filter((w) => HINDI_NUMBER_WORDS[w] < 100)
  .sort((a, b) => b.length - a.length)
  .join("|");
const LETTER_END = "(?![a-z\\u0900-\\u0963])";
export const COMPOUND_NUMBER =
  `(?:(?:ek|one|एक)\\s+)?(?:sau|hundred|सौ|एकशे)\\s+(?:and\\s+)?(?:(?:${TENS})[\\s-]+(?:${ONES})|${BELOW_100}|\\d{1,2})${LETTER_END}` +
  `|(?:${TENS})[\\s-]+(?:${ONES})${LETTER_END}`;

function parseCompound(text: string): number | null {
  const pair = new RegExp(`^(${TENS})[\\s-]+(${ONES})$`).exec(text);
  if (pair) return HINDI_NUMBER_WORDS[pair[1]] + HINDI_NUMBER_WORDS[pair[2]];
  const hundred = /^(?:(?:ek|one|एक)\s+)?(?:sau|hundred|सौ|एकशे)\s+(?:and\s+)?(.+)$/.exec(text);
  const rest = hundred && parseHindiNumber(hundred[1]);
  return typeof rest === "number" && rest < 100 ? 100 + rest : null;
}

/** Words spoken for a decimal point ("das point paanch"). Regex alternation source. */
export const DECIMAL_WORDS = "point|poynt|dashamlav|dashmlav|पॉइंट|पॉईंट|पॉइन्ट|प्वाइंट|प्वाइन्ट|प्वांइट|प्वायंट|प्वाईंट|दशमलव|दशांश";

/** Parse a number token or fraction phrase (digits, Devanagari digits, Hindi words, or sawa/saadhe/paune/dhai/dedh). */
export function parseHindiNumber(token: string): number | null {
  const cleaned = convertDevanagariDigits(token.trim().toLowerCase()).replace(/\s+/g, " ");
  if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
    const val = parseFloat(cleaned);
    return Number.isNaN(val) ? null : val;
  }
  if (cleaned in HINDI_NUMBER_WORDS) {
    return HINDI_NUMBER_WORDS[cleaned];
  }
  if (/^(?:(?:ek|one|एक)\s+)(?:sau|hundred|सौ)$/.test(cleaned)) return 100;
  const compound = parseCompound(cleaned);
  if (compound !== null) return compound;

  // Spoken decimals: "10 point 5", "das dashamlav paanch", "10 पॉइंट 5"
  const decM = new RegExp(`^(.+?)\\s+(?:${DECIMAL_WORDS})\\s+(\\S+)$`, "i").exec(cleaned);
  if (decM) {
    const whole = parseHindiNumber(decM[1]);
    const frac = parseHindiNumber(decM[2]);
    if (whole !== null && frac !== null && Number.isInteger(whole) && Number.isInteger(frac)) {
      return parseFloat(`${whole}.${frac}`);
    }
    return null;
  }

  // Standalone Hindi fractions
  if (cleaned === "dedh" || cleaned === "डेढ़" || cleaned === "डेढ") return 1.5;
  if (cleaned === "dhai" || cleaned === "ढाई") return 2.5;
  if (cleaned === "sawa" || cleaned === "सवा") return 1.25;

  // Compound fractions: sawa N, saadhe/sadhe N, paune N
  const fracM = /^(sawa|सवा|saadhe|sadhe|साढ़े|साढे|paune|पौने)\s+(.+)$/i.exec(cleaned);
  if (fracM) {
    const prefix = fracM[1].toLowerCase();
    const base = parseHindiNumber(fracM[2]);
    if (base === null) return null;
    if (prefix === "sawa" || prefix === "सवा") return base + 0.25;
    if (prefix === "paune" || prefix === "पौने") return base - 0.25;
    return base + 0.5;
  }

  return null;
}

/** Parse an ordinal token (e.g. "saatva", "सातवां", "7th", "7"). */
export function parseHindiOrdinal(token: string): number | null {
  const cleaned = convertDevanagariDigits(token.trim().toLowerCase());
  if (cleaned in HINDI_ORDINALS) {
    return HINDI_ORDINALS[cleaned];
  }
  const num = parseHindiNumber(cleaned);
  if (num !== null && Number.isInteger(num)) {
    return num;
  }
  return null;
}


/** The offline recogniser writes "surrey two" for "thirty two". Same length, so positions still fit. */
export const repairHeard = (lower: string): string =>
  lower.replace(/(^|\s)surrey(?=\s+(?:one|two|three|four|five|six|seven|eight|nine)(?:\s|$))/g, "$1thirty");
