# Pitch notes (Round 2)

Every number has a source. Read it before you quote it.

## One sentence
ASHA workers talk; ASHA Saathi fills the register, remembers the last visit, and shows when the
number just spoken is past a referral limit in their own training book. With no network.

## Market and problem
- India has roughly **9 to 10 lakh** ASHA workers ([The Week, Oct 2025](https://www.theweek.in/news/health/2025/10/17/two-decades-of-service-yet-asha-workers-demands-fade-into-hindsight-.amp.html): over nine lakh; [All India Radio](https://www.newsonair.gov.in/govt-says-10-lakh-asha-workers-playing-significant-role-in-improving-child-health-in-country/): 10 lakh). A September 2026 report quoting a government factsheet says [over 10.40 lakh](https://www.newkerala.com/news/a/over-1040-lakh-ashas-1058-lakh-anganwadi-workers-427.htm). We have not seen the factsheet, or a source for state-wise counts.
- **49.4%** of 23,853 pregnant women in NFHS-5 had at least one high-risk factor ([Journal of Global Health, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10502764/)).
- Maternal deaths: **88 per lakh live births** in 2021-23, down from 130 in 2014-16. The SDG target is under 70 ([IndiaSpend](https://www.indiaspend.com/health/how-can-india-lower-its-maternal-mortality-further-967960)).
- Health workers describe writing the same thing on paper and in an app ([UNICEF](https://www.unicef.org/stories/female-health-workers-india-new-digital-tool), about ANMs). We found **no study that measures the hours**, so do not give a number of hours saved.
- Who pays: not the ASHA. State health missions, and NGOs that already run ASHA programmes. We have no customer or pilot yet. Say so if asked.

## Edge
There are others: for example [Sakhi](https://dev.to/tushar9802/building-sakhi-hindi-voice-to-form-for-indias-asha-workers-solo-in-six-weeks-2685) (Hindi voice to form) and [SwasthyaSathi](https://swasthysathi.vercel.app). What we can show on stage:
1. **The household, not the form.** The last visit, what changed, and what is still open.
2. **The loop closes.** A high BP stays first on the list until she is referred, and then until she is seen.
3. **Speech itself works offline** on the phone, in Hindi and English, and so does the voice that answers.
4. **It can be checked.** Every value keeps the words it came from; every alert names the book and page. No LLM, so nothing is made up and a visit costs nothing to process.

## How it works
```mermaid
flowchart LR
  M[Microphone] --> R[Offline recogniser<br/>Vosk, in the browser]
  R --> X[Fixed-rule reader<br/>corrections, numbers, dates]
  X --> F[Fields with the words heard]
  F --> C{Past a limit in<br/>the ASHA books?}
  C -->|yes| A[Red card + spoken reason]
  A --> S[Referral slip]
  F --> H[She confirms]
  H --> D[(IndexedDB on the phone)]
  S --> D
  D --> W[Morning list: who first]
  W --> M
  D -. optional, signed in .-> Q[Upload queue] -.-> P[(Supabase, row-level security)]
```

## Referral limits
| Shown when | Source |
|---|---|
| BP 140/90 or above | ASHA NCD Module p28; Supplementary Book p53 |
| Hemoglobin below 7; 7 to 11 tell the ANM | ASHA Module 6 p28 |
| Danger signs in pregnancy | ASHA Module 6 p30-31 |
| Age under 19 or over 40 | ASHA Module 6 p24 |
| Newborn weight, fever above 99°F, danger signs | ASHA Module 6 p48-49, p60, p70-71 |

Books: [ASHA Module 6](https://nhm.gov.in/images/pdf/communitisation/asha/book-no-6.pdf), [Supplementary Book](https://nhsrcindia.org/sites/default/files/2025-05/Supplementary%20Book_ASHA%20Certification.pdf), [NCD Module](https://nhsrcindia.org/sites/default/files/2021-06/ASHA%20NCD%20Module-English.pdf).

## Risks, said first by us
| Risk | What we do | What is still open |
|---|---|---|
| A wrong word becomes a wrong number | Impossible values are asked about, she confirms before saving, every value shows the words heard | Accuracy with real ASHA voices is not measured |
| The alert is treated as a diagnosis | It says the ANM or doctor decides; limits come from printed books | No clinician has reviewed the rules yet |
| She trusts silence | A value not recorded is shown as not recorded, never as normal | Needs training material |
| Privacy | Works on one phone, no audio is kept, upload is optional | The phone copy is not encrypted. No legal or security review, so no real patients yet |
| Cheap phones | About 90 MB once for Hindi with voice, then no data | Not measured on a low-end phone |
| Two registers remain | CSV and print for copying | Connecting to RCH needs government permission |

## Next 30 days
Ten ASHAs and one ANM, with consent and made-up cases: word errors, time per visit against paper,
and which alerts they would have acted on.

Judge questions and the roadmap slide: [JUDGE-QA.md](JUDGE-QA.md).
