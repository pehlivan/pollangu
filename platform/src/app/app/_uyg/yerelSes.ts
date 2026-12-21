"use client";

/**
 * Mobil uygulamada (Capacitor) Web Speech yerine telefonun kendi ses motorları.
 *
 * Android web görünümünde `speechSynthesis` ve `SpeechRecognition` çalışmaz. Uygulamanın içindeyken
 * bu modül aynı arayüzü yerel eklentilere bağlar (`@capacitor-community/text-to-speech`,
 * `@capacitor-community/speech-recognition`). Böylece `ses.ts` ve bileşenler hiç değişmeden çalışır.
 * Tarayıcıda hiçbir şey yapmaz.
 */

import { eklentiVar, yerelCagir, yerelMi } from "@/lib/uygulama/kopru";
import { tanimaHataKodu, yerelHiz } from "@/lib/uygulama/yerelKabuk";

const TTS = "TextToSpeech";
const STT = "SpeechRecognition";

type Dinleyici = (e?: { error?: string }) => void;

class YerelSoz {
  text: string;
  lang = "";
  rate = 1;
  pitch = 1;
  volume = 1;
  voice: { lang?: string } | null = null;
  onstart: Dinleyici | null = null;
  onend: Dinleyici | null = null;
  onerror: Dinleyici | null = null;
  constructor(metin = "") {
    this.text = metin;
  }
}

type Ses = { name: string; lang: string; voiceURI: string; localService: boolean; default: boolean };

/** Sıradaki sözleri tek tek okuyan, `cancel()` ile kesilebilen yerel sentezleyici. */
class YerelSentezleyici {
  private kuyruk: YerelSoz[] = [];
  private kusak = 0;
  private sesListesi: Ses[] = [];
  private calisiyor = false;
  speaking = false;
  get pending() {
    return this.kuyruk.length > 0;
  }
  paused = false;

  constructor() {
    yerelCagir<{ languages?: string[] }>(TTS, "getSupportedLanguages")
      .then(({ languages }) => {
        this.sesListesi = (languages ?? []).map((l) => {
          const lang = l.replace("_", "-");
          return { name: lang, lang, voiceURI: lang, localService: true, default: false };
        });
      })
      .catch(() => {
        /* liste alınamazsa boş kalır: okuma yine denenir */
      });
  }

  getVoices(): Ses[] {
    return this.sesListesi;
  }
  addEventListener() {}
  removeEventListener() {}
  pause() {}
  resume() {}

  speak(soz: YerelSoz) {
    this.kuyruk.push(soz);
    if (!this.calisiyor) void this.isle(this.kusak);
  }

  cancel() {
    this.kusak++;
    this.kuyruk = [];
    this.speaking = false;
    this.calisiyor = false;
    yerelCagir(TTS, "stop").catch(() => {});
  }

  private async isle(kusak: number) {
    this.calisiyor = true;
    while (kusak === this.kusak && this.kuyruk.length) {
      const soz = this.kuyruk.shift()!;
      this.speaking = true;
      soz.onstart?.();
      try {
        await yerelCagir(TTS, "speak", {
          text: soz.text,
          lang: soz.voice?.lang || soz.lang || "en-US",
          rate: yerelHiz(soz.rate),
          pitch: soz.pitch,
          volume: soz.volume,
          category: "playback",
          queueStrategy: 0,
        });
        if (kusak === this.kusak) soz.onend?.();
      } catch (e) {
        if (kusak === this.kusak) soz.onerror?.({ error: (e as Error)?.message || "synthesis-failed" });
      }
    }
    if (kusak === this.kusak) {
      this.speaking = false;
      this.calisiyor = false;
    }
  }
}

type SonucOlayi = { results: { transcript: string }[][] };

/** Web Speech `SpeechRecognition` ile aynı biçimde, tek cümle dinleyen yerel tanıma. */
class YerelTanima {
  lang = "en-US";
  maxAlternatives = 3;
  continuous = false;
  interimResults = false;
  onresult: ((e: SonucOlayi) => void) | null = null;
  onerror: ((e: { error?: string }) => void) | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  private bitti = false;
  private basladi = false;

  start() {
    void this.calistir();
  }
  stop() {
    this.kapat();
  }
  abort() {
    this.kapat();
  }

  private kapat() {
    if (this.bitti) return;
    this.bitti = true;
    if (this.basladi) yerelCagir(STT, "stop").catch(() => {});
  }

  private hata(kod: string | undefined) {
    if (this.bitti) return;
    this.bitti = true;
    this.onerror?.({ error: kod });
    this.onend?.();
  }

  private async calistir() {
    try {
      const { available } = await yerelCagir<{ available?: boolean }>(STT, "available");
      if (!available) return this.hata("service-not-allowed");
      let izin = (await yerelCagir<{ speechRecognition?: string }>(STT, "checkPermissions")).speechRecognition;
      if (izin !== "granted")
        izin = (await yerelCagir<{ speechRecognition?: string }>(STT, "requestPermissions")).speechRecognition;
      if (izin !== "granted") return this.hata("not-allowed");
      if (this.bitti) return;
      this.basladi = true;
      this.onstart?.();
      const { matches } = await yerelCagir<{ matches?: string[] }>(STT, "start", {
        language: this.lang,
        maxResults: this.maxAlternatives || 3,
        partialResults: false,
        popup: false,
      });
      if (this.bitti) return;
      const liste = (matches ?? []).filter(Boolean);
      if (!liste.length) return this.hata("no-speech");
      this.bitti = true;
      this.onresult?.({ results: [liste.map((transcript) => ({ transcript }))] });
      this.onend?.();
    } catch (e) {
      this.hata(tanimaHataKodu((e as Error)?.message));
    }
  }
}

let kuruldu = false;

/** Uygulamanın içindeyse Web Speech arayüzünü yerel eklentilere bağlar (bir kez). */
export function yerelSesiKur() {
  if (kuruldu || typeof window === "undefined" || !yerelMi()) return;
  kuruldu = true;
  const w = window as unknown as Record<string, unknown>;
  const tanimla = (ad: string, deger: unknown) => {
    try {
      Object.defineProperty(w, ad, { value: deger, configurable: true, writable: true });
    } catch {
      /* tanımlanamadı: tarayıcınınki kalır */
    }
  };
  if (eklentiVar(TTS)) {
    tanimla("speechSynthesis", new YerelSentezleyici());
    tanimla("SpeechSynthesisUtterance", YerelSoz);
  }
  if (eklentiVar(STT)) {
    tanimla("SpeechRecognition", YerelTanima);
    tanimla("webkitSpeechRecognition", YerelTanima);
  }
}

yerelSesiKur();
