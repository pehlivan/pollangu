/**
 * Uygulama içi tarayıcı (Instagram, Facebook, TikTok, LinkedIn, Telegram… içinde açılan bağlantı)
 * tespiti. Google bu gömülü tarayıcılarda hesap girişine izin vermez ("disallowed_useragent")
 * ve açılır pencere çoğu zaman hiç dönmez: kullanıcı tekrar dener, sonunda misafir olarak devam eder.
 * Böyle bir tarayıcıda giriş sayfası, siteyi gerçek tarayıcıda açmayı önerir.
 */

export type UygulamaIci = { ad: string; android: boolean; ios: boolean } | null;

const KALIPLAR: [RegExp, string][] = [
  [/Instagram/i, "Instagram"],
  [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i, "Facebook"],
  [/Messenger|MessengerForiOS|Orca-Android/i, "Messenger"],
  [/musical_ly|BytedanceWebview|TikTok|trill/i, "TikTok"],
  [/LinkedInApp/i, "LinkedIn"],
  [/Snapchat/i, "Snapchat"],
  [/Twitter|TwitterAndroid/i, "X (Twitter)"],
  [/Line\//i, "LINE"],
  [/Telegram/i, "Telegram"],
  [/Pinterest/i, "Pinterest"],
  [/GSA\//i, "Google uygulaması"],
];

export function uygulamaIciTarayici(ua: string): UygulamaIci {
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);
  for (const [k, ad] of KALIPLAR) if (k.test(ua)) return { ad, android, ios };
  // Android WebView: "; wv)" işareti taşır (Chrome Custom Tabs taşımaz, onlar sorunsuz).
  if (android && /; wv\)/.test(ua)) return { ad: "uygulama", android, ios };
  // iOS'ta Safari olmayan WebKit görünümü: "Safari/" yok, "Mobile/" var (Chrome/Firefox/Edge iOS hariç).
  if (ios && /Mobile\//.test(ua) && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua))
    return { ad: "uygulama", android, ios };
  return null;
}

/** Android'de bağlantıyı Chrome'da açan intent adresi. */
export const chromedaAc = (adres: string) => {
  const u = new URL(adres);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(":", "")};package=com.android.chrome;end`;
};
