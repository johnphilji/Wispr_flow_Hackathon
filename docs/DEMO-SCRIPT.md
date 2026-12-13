# Stage demo

The 60-second run below was played through the app on a computer with the server switched off: a
synthetic voice spoke the medical sentence into the real offline recogniser, and the fields, alert,
slip and saved record were checked. Commands were typed there. **It has not been spoken by a person
into a phone yet. Do that tonight**, and drop any sentence your phone gets wrong twice.

## Tonight
1. Open the final https deployment on the demo phone, wait 10 seconds, add it to the home screen.
2. `/data`: download the offline voice for the language you will speak (Hindi 51 MB, English 44 MB).
3. `/voice-test`: wait until the app's own voice is ready (38 MB, needs internet once). Media volume up.
4. `/data` > **Reset demo data**. Do this before every run: it also clears the last demo's referral.
5. Airplane mode on, close the app, open it from the home screen, run the script twice.
6. Do not redeploy afterwards without repeating steps 1 to 5.
7. The people are made up. Say so on stage, and never use a real person's details.

## 60 seconds
| # | Say or do | Judges see |
|---|---|---|
| 1 | Show airplane mode. Wave button: **"Mera schedule batao"** / "Read my schedule" | Kamla Devi is read first: BP 146/94, no referral yet. Then Kavita's newborn visit and Sunita |
| 2 | **"Offline mode chalu karo"** / "Offline mode on" | Voice and records stay on this phone |
| 3 | **"Sunita ki visit shuru karo"** (in English offline, tap Sunita instead) | Her last visit, and what was left open |
| 4 | One breath: see below | Fields fill, 56 becomes 54, the red card appears while you are still speaking |
| 5 | Stop the mic. Wave button: **"Referral banao"**, then **"Haan"** | The slip: reasons, the book and page for each, readings, time |
| 6 | Answer the two questions, confirm, save | What changed since last time |
| 7 | Hand the phone over: "now you try" | |

**Hindi:** "Aaj Sunita ke ghar gayi. Battis hafte. Wajan chhappan kilo, nahi nahi, wajan chauvan kilo. Blood pressure ek sau
adtalis bata chhiyanve. Hemoglobin chhah point aath. Dhundhla dikh raha hai aur sir mein dard hai."

Start with "Aaj" / "Today": without it the app asks you to confirm the visit date before it saves.

**English:** "Today I visited Sunita. Thirty two weeks. Weight fifty six kilos, sorry, weight fifty four kilos. Blood pressure
one forty eight by ninety six. Hemoglobin six point eight. Complains of blurred vision and headache."

Do not say "Sunita Devi": the demo household is Sunita Sharma, and the app will rightly ask about it.

## If there is time
- "Teekakaran kholo": the same voice opens a different form.
- `/registers/pregnancy`: the register table and CSV. Say "for copying by hand, not connected to RCH".
- `/due` after the referral: "has she been seen?" stays on the list until somebody says yes.

## What the offline recognisers really do
Measured with synthetic voices, not people. The exact outputs are kept in `offlineHeard.test.ts`.
- **Hindi:** commands, names, weeks, hemoglobin, symptoms and BP all came through. This is the safer choice.
- **English:** numbers and symptoms are good. It writes "wait" for weight and "he may globe and" for
  hemoglobin; the app understands both. Indian names come out as "soon either", so the app asks
  "Did you mean Sunita Sharma?". Say "blood pressure", not "BP".
- Vaccine names are often wrong in both. Say them only with the card open, and correct by tapping.

## If it goes wrong
- Microphone fails: type the same sentence. Same engine.
- Too loud: "Replay demo (simulated)". It is labelled simulated; say so.

## Do not say
- "It diagnoses". It compares a spoken number with a limit printed in an ASHA book.
- "Connected to RCH, ANMOL or ABDM", "submitted to the government", "encrypted", "clinically validated".
- "We are the only one". Others are building voice forms for ASHAs (see `PITCH.md`).
- "Synced to the government". Signed in, all records sync to our own Supabase; ID photos and demo people never do.
