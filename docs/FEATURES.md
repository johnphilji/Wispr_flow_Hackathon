# What the app does: learn this page

**One sentence:** She talks, the register fills itself, and the app remembers the family for next time, even without internet.

## The 7 things to know
1. **Voice visit (the + button).** She speaks. Weight, BP, Hb and month fill in. "56, no no, 54" is corrected. She checks and confirms before anything is saved.
2. **Family memory.** Each family shows last visit, this visit, what changed and what is next.
3. **Who to visit first.** Families past a limit in the ASHA training book come first, with the book and page. It is not a diagnosis; the ANM or doctor decides.
4. **Referral slip.** Made from the visit. The family stays on the list until somebody confirms she was seen.
5. **Ask Saathi (green button).** "Read my schedule", "Start Sunita's visit", "Offline mode on". With the switch on the home screen turned on, she can just call "Hey Saathi" and say it in the same breath. It listens only while the app is open, and the sound stays on the phone.
6. **Works offline.** Records stay on the phone and upload later if she is signed in. Offline speech: Hindi and English, after one download.
7. **Emergency and health words.** Call 112 or 108, send location by SMS, find a hospital on the map, ask what "ANC" means. Families can use this part without an account.

## Where things are
| Button | What is there |
|---|---|
| Home | Ask Saathi, who to visit first, today's work |
| People | Every family, members, history |
| + | New visit |
| Tasks | Due today and this week |
| More | Referrals, records, emergency, backup and offline voice |

## Short answers
- **Is it ChatGPT inside?** No. Fixed rules on the phone fill the register, so nothing is made up and a visit costs nothing. Gemini is optional and only answers general health questions.
- **Who pays?** State health missions and NGOs, not the ASHA. We have no customer or pilot yet.
- **Is it linked to government portals?** No. That needs their permission.
- **Is real patient data in it?** No, made-up families only. It needs a security review first.
- **How accurate is it?** Tested with our own sentences and synthetic voices. Not yet measured with real ASHAs; that is the first thing a pilot would do.
- **Is the login safe?** Supabase handles it. Passwords travel over HTTPS and are stored hashed (bcrypt), so we never see them. Each worker can only read her own records. After 7 days without opening the app she signs in again.
- **Something you don't know?** "We have not tested that yet. It is on our pilot list."
