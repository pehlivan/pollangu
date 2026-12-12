"use client";

import { okumaSuresiMs } from "@/lib/uygulama/okuma";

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

const HIZ = 0.9;
// Süren okumanın bitiş işlevi: yeni okuma başlarken öncekini kapatır (asla üst üste okunmaz).
let oncekiniBitir: (() => void) | null = null;
// Chrome, referansı tutulmayan konuşmanın `onend`ini bazen hiç göndermez; o yüzden saklanır.
let aktif: SpeechSynthesisUtterance | null = null;

/** Süren okumayı durdurur. */
export function sesiDurdur() {
  const f = oncekiniBitir;
  oncekiniBitir = null;
  aktif = null;
  f?.();
  try {
    speechSynthesis.cancel();
  } catch {
    /* ses desteklenmiyor */
  }
}

/**
 * Metni sesli okur; önceki okumayı keser, asla üst üste okumaz.
 * `bitince`: okuma bittiğinde (ya da kesildiğinde/okunamadığında) yalnız bir kez çağrılır.
 */
export function soyle(metin: string, dil: string, bitince?: () => void) {
  sesiDurdur();
  let bitti = false;
  let baslat = 0;
  // Tarayıcı bitişi bildirmezse akış takılmasın.
  const yedek = window.setTimeout(() => bitir(), okumaSuresiMs(metin, HIZ) + 1500);
  const bitir = () => {
    if (bitti) return;
    bitti = true;
    clearTimeout(yedek);
    clearTimeout(baslat);
    if (oncekiniBitir === bitir) {
      oncekiniBitir = null;
      aktif = null;
    }
    bitince?.();
  };
  oncekiniBitir = bitir;
  try {
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = dil;
    u.rate = HIZ;
    u.onend = bitir;
    u.onerror = bitir;
    aktif = u;
    // cancel() ardından hemen speak() bazı tarayıcılarda eski sesi kesemeden yenisini başlatır
    // (üst üste binme); kısa bir ara bunu önler.
    baslat = window.setTimeout(() => {
      if (!bitti && aktif === u) speechSynthesis.speak(u);
    }, 60);
  } catch {
    bitir();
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
