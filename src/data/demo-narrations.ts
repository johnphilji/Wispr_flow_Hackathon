/**
 * Synthetic demo narrations for testing without a microphone.
 * Always clearly labelled as simulated – never presented as live voice.
 */

export interface DemoNarration {
  id: string;
  label: string;
  subtitle: string;
  text: string;
}

export const DEMO_NARRATIONS: DemoNarration[] = [
  {
    id: "complete",
    label: "1. Complete visit (Hinglish)",
    subtitle: "Name, month, weight, Hb, IFA, next visit",
    text: "Aaj Sunita ke ghar gayi. Saatva mahina chal raha hai, wajan 54 kilo hai. Hemoglobin 10.5 hai. Iron tablets diye hain. Agle hafte phir jaana hai.",
  },
  {
    id: "incomplete",
    label: "2. Incomplete visit (Hinglish)",
    subtitle: "Missing hemoglobin – triggers follow-up later",
    text: "Aaj Sunita ke ghar gayi thi. Saatva mahina chal raha hai. Weight 54 kilo hai. Iron ki goli di hai. Agle hafte dobara jaana hai.",
  },
  {
    id: "devanagari",
    label: "3. Devanagari Hindi",
    subtitle: "Devanagari script sample",
    text: "आज मीना के घर गई। पाँचवा महीना चल रहा है। वजन 48 किलो है। आयरन की गोली दी है।",
  },
];

