/**
 * Pollangu mobil uygulaması (Capacitor kabuğu) ile ilgili saf yardımcılar.
 *
 * Uygulama, siteyi kendi web görünümünde açar ve tarayıcı kimliğine `PollanguApp/<sürüm>` ekler
 * (`mobil/capacitor.config.ts`). Android web görünümünde Web Speech (sesli okuma, konuşma tanıma)
 * çalışmaz ve Google web girişi engellidir; bunların yerine telefonun yerel eklentileri kullanılır.
 */

/** Sayfa Pollangu'nun kendi mobil uygulamasında mı açık (tarayıcı kimliğinden)? */
export function pollanguUygulamasiMi(ua: string | undefined | null): boolean {
  return !!ua && /\bPollanguApp\//.test(ua);
}

/**
 * Yerel konuşma tanıma eklentisinin hata mesajını Web Speech hata koduna çevirir
 * (`ses.ts` aynı kodlarla çalışır: "not-allowed", "no-speech" …).
 */
export function tanimaHataKodu(mesaj: string | undefined | null): string | undefined {
  const m = (mesaj ?? "").toLowerCase();
  if (!m) return undefined;
  if (/permission|not granted|denied|izin/.test(m)) return "not-allowed";
  if (/no match|no speech|speech timeout|didn't understand/.test(m)) return "no-speech";
  if (/language/.test(m)) return "language-not-supported";
  if (/audio|microphone|mikrofon/.test(m)) return "audio-capture";
  if (/network|server|connection/.test(m)) return "network";
  if (/not available|unavailable|not supported/.test(m)) return "service-not-allowed";
  if (/busy|cancel|abort|client/.test(m)) return "aborted";
  return undefined;
}

/** Web Speech hızı (0.75–0.9) yerel seslendirmede de aynı; uç değerler eklentinin aralığına kırpılır. */
export function yerelHiz(hiz: number | undefined): number {
  const h = Number.isFinite(hiz) ? (hiz as number) : 1;
  return Math.min(2, Math.max(0.1, h));
}
