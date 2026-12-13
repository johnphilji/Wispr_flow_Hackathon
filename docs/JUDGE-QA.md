# Judge questions and roadmap

Say what is built, what is next, and what we chose not to do. Never claim a roadmap item works.

## What is live today
| Idea | Status |
|---|---|
| Voice visit logging, offline | Built. The main demo |
| Saved offline, uploaded later | Built. Optional Supabase sync needs an account and a set-up project: rehearse before showing it |
| Emergency calls, location SMS, own contacts | Built: `/sos`. The SMS app opens with the text ready; she presses send |
| Offline glossary, by voice | Built: health words, danger signs with book pages, and 5 schemes |
| Family mode | Built: `/citizen`. Health guide and emergency numbers, no household records |
| Supervisor dashboard | Roadmap. Each login sees only its own records today |
| Hospital and specialist directory | Roadmap. Needs a checked list for each block; we will not show invented hospitals |
| Attendance, leave, supplies, masked calls, government APIs | Roadmap |

## Answers
**How much fits offline?** Records are in IndexedDB, not localStorage. A visit is a few KB of text, so tens of
thousands fit in 50–100 MB. Chrome lets a site use up to about 60% of the disk. The voice files are the big part:
about 90 MB once for Hindi. We ask the browser for persistent storage, but it may refuse, so there is also a backup file.

**How do you identify a villager with no internet?** She already knows her households. We use the household list on the
phone and never ask for Aadhaar. Aadhaar's signed QR can be checked offline, but using it needs a legal basis and
consent, so we leave it out until a health department asks for it.

**Do you stamp GPS on visits?** No. Location is read only when she taps the SOS message. Tracking a health worker
or a pregnant woman's home is a privacy decision for the programme and the worker, not a default.

**Does GPS work offline?** Yes, it uses satellites. The first fix can be slow indoors, so the SMS can be sent without it.
SMS needs a phone signal, but not mobile data.

**How would government data arrive?** Download at the health centre, work in the field, upload on return. RCH and ABDM
need permission and certification. We are not connected to either.

**What about harassment?** Today: 112, the 181 helpline and a location SMS to a person she trusts. Next: masked
calls through a telephony provider, so numbers are not shared.

**Why no LLM?** A model can invent a value. Our rules leave it blank, ask, and show the words heard. They also run
on the phone, free and offline.

**What is the stack?** Next.js, React, TypeScript, a service worker and IndexedDB. Vosk for offline speech, our own
on-device voices, optional Supabase with row-level security.

**What would version 1 take?** An estimate, not a promise: 5 people for 8–10 weeks (offline app, backend and health
data, voice, low-literacy design, field operations), then 10–15 ASHAs at one PHC for two weeks. We measure time
per visit against paper, word errors, and records lost (target: zero).

## Roadmap slide
1. **Pilot:** one PHC, privacy and clinical review, accents measured.
2. **Team:** supervisor view with roles and consent, checked local hospital list, supply requests.
3. **Scale:** masked calls, attendance and leave, government systems with permission.

One line: *"We finished the visit first, because everything else depends on that record being right."*

**Do you use AI?** The visit record never depends on it: extraction is rule-based and works offline. An optional online answer (Gemini) handles health questions the app does not know, after the worker says yes. It gets the question only, never a record, and answers with a dose or diagnosis are blocked.
