/**
 * Uygulama içi tarayıcı tespiti (saf, testli).
 *
 * Instagram, Facebook, TikTok gibi uygulamaların kendi içinde açtığı sayfalarda (WebView) Google,
 * güvenlik gereği girişe izin vermez ("403: disallowed_useragent"). Kullanıcı Google penceresinde
 * hata görür ya da hiçbir şey olmaz. Bu yüzden böyle bir tarayıcıda Google'ı denemeden önce
 * sayfayı gerçek tarayıcıda açmasını söyleriz. E-posta ile giriş orada da çalışır.
 */

export type UygulamaIci = { ad: string; android: boolean; ios: boolean };

const BILINEN: [RegExp, string][] = [
  [/Instagram/i, "Instagram"],
  [/FBAN|FBAV|FB_IAB|FBIOS/i, "Facebook"],
  [/Messenger/i, "Messenger"],
  [/musical_ly|BytedanceWebview|TikTok/i, "TikTok"],
  [/LinkedInApp/i, "LinkedIn"],
  [/Snapchat/i, "Snapchat"],
  [/Twitter/i, "X (Twitter)"],
  [/\bLine\//, "LINE"],
  [/Telegram/i, "Telegram"],
  [/WhatsApp/i, "WhatsApp"],
];

export function uygulamaIciTarayici(ua: string | undefined | null): UygulamaIci | null {
  if (!ua) return null;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);
  for (const [desen, ad] of BILINEN) if (desen.test(ua)) return { ad, android, ios };
  // Android'in çıplak WebView'i UA'ya "; wv)" ekler.
  if (android && /;\s*wv\)/.test(ua)) return { ad: "uygulama", android, ios };
  // iOS'ta Safari ve diğer tarayıcılar (CriOS, FxiOS, EdgiOS) "Safari/" taşır; WKWebView taşımaz.
  if (ios && /AppleWebKit/i.test(ua) && !/Safari\//i.test(ua)) return { ad: "uygulama", android, ios };
  return null;
}

/** Android'de sayfayı Chrome'da açan bağlantı (Chrome yoksa varsayılan tarayıcıya düşer). */
export function chromeBaglantisi(url: string): string | null {
  const m = /^https:\/\/(.+)$/.exec(url);
  if (!m) return null;
  return `intent://${m[1]}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}
