# Manual offline test (about 10 minutes, one Android phone)

These need a real phone and microphone and have **not** been done yet.
Use a production build on https; service workers and the microphone do not work on plain http.

1. Open the app online. Wait 10 seconds. Add it to the home screen.
2. `/data` > Offline awaaz > Download. Note the time taken: ____
3. Turn on airplane mode, close the app completely, open it from the home screen. It opens.
4. Voice Guide: "Naya ghar shuru karo", give a name and village, "Haan".
5. "Visit shuru karo". The line under the mic says "Offline awaaz (isi phone par)".
6. Say: "Aathva mahina hai. Wajan 54 kilo, nahi 56 kilo. Iron ki goli di. Agli visit saat din baad."
   Check: weight 56, with the correction shown. Note wrong words: ____
7. "Aage badho", answer, then "Haan" to save. "Is phone par save ho gaya".
8. Restart the phone, still in airplane mode. The household and the visit are there.
9. With cloud sync set up: the visit says it is waiting. Turn the internet on: it syncs, and the
   database has exactly one row. Repeat, closing the app while it syncs: still one row.
10. Change one visit on two phones while both are offline, then connect both: the second one asks
    which version to keep.

For tomorrow's demo: do steps 1 to 8 on the demo phone tonight. Keep "Demo replay" as plan B.
