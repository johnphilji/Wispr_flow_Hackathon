/** Scriptable stand-in for the browser's SpeechRecognition, used only by tests. */

type Handler = ((e: unknown) => void) | null;

export class FakeRecognition {
  static instances: FakeRecognition[] = [];
  static throwOnStart = false;
  static get last(): FakeRecognition {
    return FakeRecognition.instances[FakeRecognition.instances.length - 1];
  }

  continuous = false;
  interimResults = false;
  lang = "";
  maxAlternatives = 1;
  aborted = false;
  stopped = false;
  onstart: Handler = null;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: Handler = null;
  private results: Array<{ isFinal: boolean; length: number; 0: { transcript: string } }> = [];

  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {
    if (FakeRecognition.throwOnStart) throw new Error("InvalidStateError");
    this.onstart?.({});
  }
  stop() {
    this.stopped = true;
  }
  abort() {
    this.aborted = true;
  }

  /** Emit one result; an interim is replaced by the next result, as browsers do. */
  hear(transcript: string, isFinal: boolean) {
    const lastResult = this.results[this.results.length - 1];
    if (lastResult && !lastResult.isFinal) this.results.pop();
    this.results.push({ isFinal, length: 1, 0: { transcript } });
    this.onresult?.({ resultIndex: this.results.length - 1, results: this.results });
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.onend?.({});
  }
  end() {
    this.onend?.({});
  }
}

export function installFakeRecognition(): void {
  FakeRecognition.instances = [];
  FakeRecognition.throwOnStart = false;
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
}

export function removeRecognition(): void {
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
}
