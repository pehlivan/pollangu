/**
 * Capacitor yerel köprüsü: mobil uygulama siteyi açarken sayfaya `window.Capacitor` koyar.
 * Sitenin paketine Capacitor eklenmez; eklentiler köprünün `nativePromise` işleviyle çağrılır.
 * Tarayıcıda (köprü yokken) `yerelMi()` false döner ve hiçbir şey değişmez.
 */

type Kopru = {
  isNativePlatform?: () => boolean;
  isPluginAvailable?: (ad: string) => boolean;
  nativePromise?: (eklenti: string, yontem: string, secenekler?: object) => Promise<unknown>;
};

function kopru(): Kopru | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { Capacitor?: Kopru }).Capacitor ?? null;
}

/** Sayfa Pollangu'nun Android/iOS uygulamasının içinde mi çalışıyor? */
export function yerelMi(): boolean {
  try {
    return !!kopru()?.isNativePlatform?.();
  } catch {
    return false;
  }
}

/** Bu yerel eklenti uygulamada var mı (eski uygulama sürümlerinde olmayabilir)? */
export function eklentiVar(ad: string): boolean {
  const k = kopru();
  if (!k?.nativePromise || !yerelMi()) return false;
  try {
    return k.isPluginAvailable ? k.isPluginAvailable(ad) : true;
  } catch {
    return false;
  }
}

/** Yerel eklenti yöntemini çağırır. Eklenti yoksa reddedilir. */
export function yerelCagir<T = unknown>(eklenti: string, yontem: string, secenekler: object = {}): Promise<T> {
  const k = kopru();
  if (!k?.nativePromise) return Promise.reject(new Error("Yerel köprü yok"));
  return k.nativePromise(eklenti, yontem, secenekler) as Promise<T>;
}
