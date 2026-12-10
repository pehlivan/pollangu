"use client";

/** Web Speech API sarmalayıcıları (Chrome/Edge en iyi; Firefox'ta tanıma yok). */

type TanimaSonucu = { transcript: string };
type TanimaOlayi = { results: ArrayLike<ArrayLike<TanimaSonucu>> };
export type Tanima = {
  lang: string;
  maxAlternatives: number;
  onresult: ((e: TanimaOlayi) => void) | null;
  onerror: (() => void) | null;
  start(): void;
};
type TanimaSinifi = new () => Tanima;

export function tanimaSinifi(): TanimaSinifi | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: TanimaSinifi; webkitSpeechRecognition?: TanimaSinifi };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Metni sesli okur. */
export function soyle(metin: string, dil: string) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = dil;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch {
    /* ses desteklenmiyor */
  }
}

/** Mikrofonu dinler; olası tüm metinleri döner. */
export function dinle(dil: string, sonuc: (alternatifler: string[]) => void, hata: () => void): boolean {
  const SR = tanimaSinifi();
  if (!SR) return false;
  const r = new SR();
  r.lang = dil;
  r.maxAlternatives = 3;
  r.onresult = (e) => sonuc(Array.from(e.results[0] ?? [], (a) => a.transcript));
  r.onerror = hata;
  r.start();
  return true;
}
