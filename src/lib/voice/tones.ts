/** tones.ts – Two soft sounds made on the phone: "listening now" and "done". Can be muted. */

const MUTED = "asha.tones_off.v1";
let audio: AudioContext | null = null;

export function tonesOn(): boolean {
  try {
    return localStorage.getItem(MUTED) !== "1";
  } catch {
    return false;
  }
}
export function setTones(on: boolean): void {
  try {
    if (on) localStorage.removeItem(MUTED);
    else localStorage.setItem(MUTED, "1");
  } catch {
    // Preference only
  }
}

const NOTES = { listen: [520, 780], done: [880] };

export function tone(kind: keyof typeof NOTES): void {
  if (typeof AudioContext === "undefined" || !tonesOn()) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") void audio.resume().catch(() => {});
    NOTES[kind].forEach((hz, i) => {
      const at = audio!.currentTime + i * 0.07;
      const osc = audio!.createOscillator();
      const gain = audio!.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.05, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
      osc.connect(gain).connect(audio!.destination);
      osc.start(at);
      osc.stop(at + 0.1);
    });
  } catch {
    // No sound output
  }
}
