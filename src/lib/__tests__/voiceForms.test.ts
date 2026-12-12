import { describe, expect, it } from "vitest";
import { parseAnswer, parseForm } from "../forms/parse";
import { FORMS, getForm, type FormId } from "../forms/schemas";

const NOW = new Date(2026, 11, 12);
const read = (form: FormId, text: string) => parseForm(getForm(form)!, text, NOW);
const values = (form: FormId, text: string) =>
  Object.fromEntries(Object.entries(read(form, text)).map(([k, r]) => [k, r.status === "not_recorded" ? "not_recorded" : r.value]));
const answer = (form: FormId, id: string, text: string) =>
  parseAnswer(getForm(form)!.fields.find((f) => f.id === id)!, text, NOW);

describe("child and immunisation", () => {
  it("fills the demo sentence", () => {
    expect(values("child", "weight 6.5 kg, temperature 99")).toEqual({ weight_kg: 6.5, temperature_f: 99 });
  });

  it("reads the same without punctuation, as a recogniser returns it", () => {
    expect(
      values("child", "baccha 6 mahine ka hai wajan saadhe chhe kilo taapmaan ninyanbe bcg aur opv lag gaya penta 3 baaki hai mcp card dekha hai agli visit 15 din baad")
    ).toEqual({
      age_months: 6, weight_kg: 6.5, temperature_f: 99, vaccines_given: "BCG, OPV", vaccines_pending: "Pentavalent-3",
      mcp_card_seen: true, next_visit: "2026-12-27",
    });
  });

  it("reads Devanagari", () => {
    expect(values("child", "बच्चा ६ महीने का है वज़न साढ़े छह किलो तापमान निन्यानबे बीसीजी लग गया पेंटा तीन बाकी है बुखार नहीं है")).toEqual({
      age_months: 6, weight_kg: 6.5, temperature_f: 99, vaccines_given: "BCG", vaccines_pending: "Pentavalent-3", fever: false,
    });
  });

  it("reads the spellings the offline Hindi model writes", () => {
    expect(values("child", "वजन साढ़े छह किलो तापमान निन्यानवे पेंटावेलेंट तीन बाकी है")).toEqual({
      weight_kg: 6.5, temperature_f: 99, vaccines_pending: "Pentavalent-3",
    });
    expect(values("child", "तापमान अट्ठानवे पॉइंट चार").temperature_f).toBe(98.4);
    expect(values("child", "तापमान पंचानवे").temperature_f).toBe(95);
  });

  it("reads English number words", () => {
    expect(values("child", "weight is six point five kilos temperature is ninety nine point four")).toEqual({ weight_kg: 6.5, temperature_f: 99.4 });
  });

  it("does not work out vaccines that nobody named", () => {
    expect(values("child", "baccha 9 mahine ka hai teeka lagwaya hai")).toEqual({ age_months: 9 });
    expect(values("child", "aaj BCG")).toEqual({});
  });

  it("the last word on a vaccine counts", () => {
    expect(values("child", "BCG baaki hai. BCG lag gaya")).toEqual({ vaccines_given: "BCG" });
  });
});

describe("newborn", () => {
  it("reads grams, kilo plus gram and thousands", () => {
    expect(values("newborn", "wajan 2800 gram").weight_kg).toBe(2.8);
    expect(values("newborn", "wajan 2 kilo 800 gram").weight_kg).toBe(2.8);
    expect(values("newborn", "wajan do hazaar aath sau gram").weight_kg).toBe(2.8);
    expect(values("newborn", "wajan dhai kilo").weight_kg).toBe(2.5);
  });

  it("keeps the visit day apart from the next visit", () => {
    expect(values("newborn", "saatve din ki visit. agli visit 7 din baad")).toEqual({ visit_day: 7, next_visit: "2026-12-19" });
    expect(values("newborn", "day 14 visit")).toEqual({ visit_day: 14 });
    expect(values("newborn", "3 din se ro raha hai")).toEqual({});
  });

  it("reads each sign with its own words", () => {
    expect(values("newborn", "doodh theek se pi raha hai rona kamzor hai chhaati nahi dhans rahi pilapan hai")).toEqual({
      feeding_well: true, cry_weak: true, chest_indrawing: false, yellow: true,
    });
    expect(values("newborn", "doodh kam pi raha hai rona theek hai naabhi saaf hai")).toEqual({
      feeding_well: false, cry_weak: false, cord_pus: false,
    });
    expect(values("newborn", "doodh nahi pi raha, weak cry")).toEqual({ feeding_well: false, cry_weak: true });
  });
});

describe("general illness", () => {
  it("shares one verb between several signs", () => {
    expect(values("general", "bukhar aur khansi nahi hai")).toEqual({ fever: false, cough: false });
    expect(values("general", "no fever or cough")).toEqual({ fever: false, cough: false });
    expect(values("general", "bukhar hai lekin khansi nahi hai")).toEqual({ fever: true, cough: false });
    expect(values("general", "fever is there no cough")).toEqual({ fever: true, cough: false });
  });

  it("reads how long without taking it for the temperature", () => {
    expect(values("general", "3 din se bukhar hai taapmaan ek sau ek")).toEqual({ illness_days: 3, fever: true, temperature_f: 101 });
    expect(values("general", "fever for 3 days")).toMatchObject({ illness_days: 3 });
  });

  it("a name alone is not an answer", () => {
    expect(values("general", "khansi ke baare mein poocha")).toEqual({});
  });

  it("keeps 'not known' as not recorded", () => {
    expect(values("general", "taapmaan nahi liya, khansi pata nahi")).toEqual({ temperature_f: "not_recorded", cough: "not_recorded" });
  });

  it("converts a Celsius thermometer and keeps the spoken words", () => {
    expect(read("general", "temperature 38 degree celsius").temperature_f).toMatchObject({ value: 100.4, phrase: "38 degree celsius" });
  });
});

describe("NCD", () => {
  it("reads BP in the ways it is said", () => {
    for (const said of ["BP 140/90", "bp 140 by 90", "BP ek sau chalis bata nabbe", "बीपी 140 बटा 90", "blood pressure one hundred and forty over ninety"]) {
      expect(values("ncd", said), said).toEqual({ blood_pressure: "140/90" });
    }
  });

  it("does not take family history for a reading", () => {
    expect(values("ncd", "sugar 160 tambaku khate hain sharab nahi peete parivar mein sugar ki bimari hai")).toEqual({
      blood_sugar: 160, tobacco_use: true, alcohol_use: false, family_history_ncd: true,
    });
  });
});

describe("real output of the offline Hindi model (synthetic speech through Vosk 0.22)", () => {
  it("fills the forms from it", () => {
    expect(values("child", "वजन साढ़े छह किलो तापमान निन्यानवे")).toEqual({ weight_kg: 6.5, temperature_f: 99 });
    expect(values("child", "बच्चा छह महीने का है")).toEqual({ age_months: 6 });
    expect(values("general", "तीन दिन से बुखार है खासी नहीं है")).toEqual({ illness_days: 3, fever: true, cough: false });
    expect(values("newborn", "दूध ठीक से पी रहा है पीलापन नहीं है")).toEqual({ feeding_well: true, yellow: false });
    expect(values("newborn", "वजन दो किलो आठ सौ ग्राम")).toEqual({ weight_kg: 2.8 });
    expect(values("newborn", "अगले सात दिन बाद")).toEqual({ next_visit: "2026-12-19" });
  });
});

describe("words the recogniser got wrong", () => {
  it("never hand one name the verdict of another", () => {
    // Really happened in the browser: "पेंटावेलेंट" came back as "पेटा बेलेट".
    expect(values("child", "बीसीजी गया पेटा बेलेट तीन बाकी है")).toEqual({ vaccines_given: "BCG" });
    expect(values("child", "बीसीजी पेटा बेलेट तीन बाकी है")).toEqual({});
    expect(values("general", "बुखार है कासी नहीं है")).toEqual({ fever: true });
    expect(values("general", "bukhar hai nahi")).toEqual({ fever: false });
  });

  it("still reads the ordinary ways of saying given and pending", () => {
    expect(values("child", "BCG nahi laga hai")).toEqual({ vaccines_pending: "BCG" });
    expect(values("child", "BCG lagi nahi hai")).toEqual({ vaccines_pending: "BCG" });
    expect(values("child", "OPV 2 lag chuka hai, OPV 3 ka dose baaki hai")).toEqual({ vaccines_given: "OPV-2", vaccines_pending: "OPV-3" });
    expect(values("child", "BCG OPV aur penta 1 lag gaye hain")).toEqual({ vaccines_given: "BCG, OPV, Pentavalent-1" });
  });
});

describe("corrections and doubts", () => {
  it("a correction word replaces the value and remembers the old one", () => {
    expect(read("child", "wajan 6 kilo nahi 7 kilo").weight_kg).toMatchObject({ status: "heard", value: 7, correctedFrom: 6 });
    expect(read("child", "taapmaan 99 sorry 98").temperature_f).toMatchObject({ status: "heard", value: 98, correctedFrom: 99 });
  });

  it("two values without one are asked about, not chosen", () => {
    expect(read("child", "wajan 6 kilo hai. wajan 7 kilo hai").weight_kg).toMatchObject({ status: "check", reason: "two_values", value: 7, other: 6 });
  });

  it("an impossible value is asked about", () => {
    expect(read("child", "wajan 65 kilo").weight_kg).toMatchObject({ status: "check", reason: "range", value: 65 });
    expect(read("child", "temperature 990").temperature_f).toMatchObject({ status: "check", reason: "range" });
  });

  it("a vague date never becomes a date", () => {
    expect(read("child", "agle mahine phir aana").next_visit).toMatchObject({ status: "check", reason: "vague_date", value: null });
  });
});

describe("one answer at a time", () => {
  it("accepts bare answers", () => {
    expect(answer("child", "weight_kg", "saadhe chhe")?.value).toBe(6.5);
    expect(answer("child", "temperature_f", "ninyanbe")?.value).toBe(99);
    expect(answer("child", "age_months", "6")?.value).toBe(6);
    expect(answer("child", "age_months", "6 mahine")?.value).toBe(6);
    expect(answer("child", "fever", "haan")?.value).toBe(true);
    expect(answer("newborn", "cry_weak", "theek hai")?.value).toBe(false);
    expect(answer("newborn", "visit_day", "saatva")?.value).toBe(7);
    expect(answer("child", "next_visit", "kal")?.value).toBe("2026-12-13");
    expect(answer("child", "vaccines_pending", "penta 3 aur rota 3")?.value).toBe("Pentavalent-3, Rotavirus-3");
    expect(answer("ncd", "blood_pressure", "140 by 90")?.value).toBe("140/90");
  });

  it("keeps 'not done' and refuses nonsense", () => {
    expect(answer("child", "weight_kg", "pata nahi")?.status).toBe("not_recorded");
    expect(answer("child", "weight_kg", "machine kharab")).toBeNull();
    expect(answer("child", "weight_kg", "65")?.status).toBe("check");
  });
});

describe("every form", () => {
  it.each(FORMS.map((f) => [f.id, f] as const))("%s reads its own example in every language with nothing left to check", (_id, f) => {
    for (const lang of ["hi", "en", "mr", "kn"] as const) {
      const r = parseForm(f, f.example[lang], NOW);
      expect(Object.keys(r).length, `${lang}: ${f.example[lang]}`).toBeGreaterThanOrEqual(3);
      expect(Object.entries(r).filter(([, x]) => x.status === "check"), lang).toEqual([]);
    }
  });

  it("has unique field ids and a label in every language", () => {
    for (const f of FORMS) {
      expect(new Set(f.fields.map((x) => x.id)).size).toBe(f.fields.length);
      for (const x of f.fields) for (const l of ["hi", "en", "mr", "kn"] as const) expect(x.label[l]).toBeTruthy();
    }
  });
});
