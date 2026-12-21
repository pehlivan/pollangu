/**
 * Android/iOS uygulaması (Capacitor) köprüsü. Uygulama siteyi kendi içinde (WebView) açar; orada
 * tarayıcının konuşma tanıma ve Google girişi çalışmaz, yerel eklentiler kullanılır. Eklentiler
 * npm paketi olarak siteye girmez: Capacitor'ın yerel tarafı `window.Capacitor.Plugins` üzerinden
 * sunar. Sitede (`Capacitor` yok) bu dosyadaki her şey `null`/`false` döner, davranış değişmez.
 *
 * Uygulamada kurulması gereken eklentiler (adları burada sabit):
 * - `SpeechRecognition`: @capacitor-community/speech-recognition (konuşma tanıma, RECORD_AUDIO izni)
 * - `TextToSpeech`: @capacitor-community/text-to-speech (sesli okuma)
 * - `FirebaseAuthentication`: @capacitor-firebase/authentication (yerel Google girişi)
 */

type CapacitorKopru = {
  isNativePlatform?: () => boolean;
  isPluginAvailable?: (ad: string) => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, unknown>;
};

const kopru = (w: unknown = typeof window === "undefined" ? undefined : window): CapacitorKopru | null =>
  ((w as { Capacitor?: CapacitorKopru } | undefined)?.Capacitor ?? null) || null;

/** Sayfa Pollangu'nun Android/iOS uygulamasının içinde mi? */
export function yerelUygulamaMi(w?: unknown): boolean {
  try {
    return kopru(w)?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

/** Uygulamanın platformu ("android" | "ios"); sitede `null`. */
export function yerelPlatform(w?: unknown): "android" | "ios" | null {
  if (!yerelUygulamaMi(w)) return null;
  const p = kopru(w)?.getPlatform?.();
  return p === "android" || p === "ios" ? p : null;
}

/** Yerel eklenti: yalnız uygulamada ve eklenti kuruluysa. */
export function yerelEklenti<T>(ad: string, w?: unknown): T | null {
  if (!yerelUygulamaMi(w)) return null;
  const k = kopru(w)!;
  try {
    if (k.isPluginAvailable && !k.isPluginAvailable(ad)) return null;
  } catch {
    return null;
  }
  return (k.Plugins?.[ad] as T | undefined) ?? null;
}

/* ---- Eklenti arayüzleri (yalnız kullandığımız kısım) ---- */

export type YerelTanima = {
  available(): Promise<{ available: boolean }>;
  checkPermissions(): Promise<{ speechRecognition: string }>;
  requestPermissions(): Promise<{ speechRecognition: string }>;
  start(o: {
    language: string;
    maxResults?: number;
    partialResults?: boolean;
    popup?: boolean;
    prompt?: string;
  }): Promise<{ matches?: string[] } | void>;
  stop(): Promise<void>;
};

export type YerelOkuma = {
  speak(o: {
    text: string;
    lang: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
  }): Promise<void>;
  stop(): Promise<void>;
  isLanguageSupported?(o: { lang: string }): Promise<{ supported: boolean }>;
};

export type YerelGiris = {
  signInWithGoogle(o?: { skipNativeAuth?: boolean }): Promise<{ credential?: { idToken?: string | null } | null }>;
  signOut?(): Promise<void>;
};

export const yerelTanima = (w?: unknown) => yerelEklenti<YerelTanima>("SpeechRecognition", w);
export const yerelOkuma = (w?: unknown) => yerelEklenti<YerelOkuma>("TextToSpeech", w);
export const yerelGiris = (w?: unknown) => yerelEklenti<YerelGiris>("FirebaseAuthentication", w);

/**
 * Yerel konuşma tanıma hatasını Web Speech hata koduna çevirir (mesajlar ve "konuşma kullanılamıyor"
 * sayacı aynı kalsın). Android SpeechRecognizer iletileri İngilizcedir.
 */
export function yerelTanimaHatasi(e: unknown): string | undefined {
  const m = String((e as { message?: string } | null)?.message ?? e ?? "").toLowerCase();
  if (/permission|not.?allowed|denied/.test(m)) return "not-allowed";
  if (/no match|didn.?t understand|no speech|speech timeout|timeout/.test(m)) return "no-speech";
  if (/network|server/.test(m)) return "network";
  if (/language/.test(m)) return "language-not-supported";
  if (/audio|recorder|microphone|busy/.test(m)) return "audio-capture";
  if (/not available|unavailable|not implemented/.test(m)) return "service-not-allowed";
  return undefined;
}

/** Yerel Google girişinde kullanıcının vazgeçmesi (hata değil). */
export function yerelGirisIptalMi(e: unknown): boolean {
  const m = String((e as { message?: string } | null)?.message ?? e ?? "").toLowerCase();
  return /cancel|iptal|12501/.test(m);
}
