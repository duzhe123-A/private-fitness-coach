import type { Settings } from "../types.ts";

let audioCtx: AudioContext | null = null;
let unlocked = false;
let zhVoice: SpeechSynthesisVoice | null = null;

function getCtx(): AudioContext | null {
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

function pickVoice(): void {
  if (!("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  zhVoice =
    voices.find((voice) => voice.lang === "zh-CN") ||
    voices.find((voice) => voice.lang.startsWith("zh")) ||
    null;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  pickVoice();
  window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
}

export function unlockAudio(): void {
  unlocked = true;
  const ctx = getCtx();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume();
  }
  if (ctx) {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const warm = new SpeechSynthesisUtterance(" ");
    warm.volume = 0;
    warm.lang = "zh-CN";
    window.speechSynthesis.speak(warm);
  }
}

export function speak(text: string, settings: Settings): void {
  if (!settings.voice || !unlocked) return;
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = 1.02;
    utter.pitch = 1;
    if (zhVoice) utter.voice = zhVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Speech synthesis can fail on some browsers; beeps remain available.
  }
}

export function stopSpeech(): void {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function tone(freq: number, duration: number, gainValue: number, delay = 0): void {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function beep(kind: "tick" | "go" | "rest" | "done", settings: Settings): void {
  if (!settings.beeps || !unlocked) return;
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (kind === "tick") tone(880, 0.12, 0.12);
  if (kind === "go") {
    tone(660, 0.12, 0.14);
    tone(990, 0.18, 0.16, 0.12);
  }
  if (kind === "rest") tone(520, 0.2, 0.12);
  if (kind === "done") {
    tone(523, 0.14, 0.14);
    tone(659, 0.14, 0.14, 0.14);
    tone(784, 0.22, 0.16, 0.28);
  }
}

export function isAudioUnlocked(): boolean {
  return unlocked;
}
