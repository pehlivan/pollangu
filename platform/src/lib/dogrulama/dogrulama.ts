/**
 * Kayıt/giriş ve profil formlarının saf doğrulama kuralları. Firebase'e bağımlı değildir, testlidir.
 * Aynı kurallar eski statik sitede (`js/app.js`, "Doğrulama" bölümü) de var; birini değiştirirsen ötekini de değiştir.
 */

export const SIFRE_EN_AZ = 8;
export const SIFRE_EN_FAZLA = 128;
export const AD_EN_AZ = 2;
export const AD_EN_FAZLA = 24;
export const MESLEK_EN_AZ = 2;
export const MESLEK_EN_FAZLA = 40;
/** Pollangu 13 yaş ve üzeri içindir (gizlilik politikası 14. bölüm, Play Console hedef kitlesi 13+). */
export const YAS_EN_AZ = 13;
export const YAS_EN_FAZLA = 120;

/** Sık yapılan alan adı yazım hataları → doğrusu. */
const ALAN_ADI_DUZELTME: Record<string, string> = {
  "gm.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmail.com.tr": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.com.tr": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "icloud.co": "icloud.com",
  "icloud.con": "icloud.com",
  "yandex.co": "yandex.com",
};

// Yerel kısım: harf, rakam ve . _ % + - ; nokta ile başlayıp bitmez, art arda iki nokta olmaz.
const YEREL = /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$/i;
// Alan adı: en az iki parça, her parça harf/rakam/tire (tireyle başlamaz/bitmez), son parça en az 2 harf.
const ALAN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export type EpostaSonucu = { tamam: true; eposta: string } | { tamam: false; hata: string; oneri?: string };

export function epostaKontrol(ham: string): EpostaSonucu {
  const e = ham.trim();
  if (!e) return { tamam: false, hata: "E-posta adresini yaz." };
  if (e.length > 254) return { tamam: false, hata: "E-posta adresi çok uzun." };
  const at = e.lastIndexOf("@");
  const yerel = e.slice(0, at);
  const alan = e.slice(at + 1).toLowerCase();
  if (at < 1 || yerel.includes("@") || yerel.length > 64 || !YEREL.test(yerel) || !ALAN.test(alan)) {
    return { tamam: false, hata: "Geçerli bir e-posta adresi yaz (ör. ad@gmail.com)." };
  }
  const dogru = ALAN_ADI_DUZELTME[alan];
  if (dogru) {
    const oneri = `${yerel}@${dogru}`;
    return { tamam: false, hata: `Bunu mu demek istedin: ${oneri}?`, oneri };
  }
  return { tamam: true, eposta: `${yerel}@${alan}` };
}

/** Kayıtta istenen şifre kuralı. Girişte uygulanmaz (eski hesaplar 6 karakterle açılmış olabilir). */
export function sifreKontrol(sifre: string, eposta = ""): string | null {
  if (sifre.length < SIFRE_EN_AZ) return `Şifre en az ${SIFRE_EN_AZ} karakter olmalı.`;
  if (sifre.length > SIFRE_EN_FAZLA) return `Şifre en fazla ${SIFRE_EN_FAZLA} karakter olabilir.`;
  if (!/\p{L}/u.test(sifre) || !/\p{N}/u.test(sifre)) return "Şifrede en az bir harf ve bir rakam olmalı.";
  if (/^\s|\s$/.test(sifre)) return "Şifre boşlukla başlayamaz ya da bitemez.";
  const yerel = eposta.trim().split("@")[0]?.toLowerCase();
  if (yerel && yerel.length >= 3 && sifre.toLowerCase().includes(yerel)) return "Şifre e-posta adını içermesin.";
  return null;
}

export type Profil = { u: string; a?: string; j?: string };
export type ProfilHatalari = Partial<Record<keyof Profil, string>>;
export type ProfilSonucu = { tamam: true; profil: Profil } | { tamam: false; hatalar: ProfilHatalari };

const bosluklariDuzelt = (s: string) => s.trim().replace(/\s+/g, " ");

export function adKontrol(ham: string): string | null {
  const u = bosluklariDuzelt(ham);
  if (!u) return "Kullanıcı adını yaz.";
  if ([...u].length < AD_EN_AZ) return `Kullanıcı adı en az ${AD_EN_AZ} karakter olmalı.`;
  if ([...u].length > AD_EN_FAZLA) return `Kullanıcı adı en fazla ${AD_EN_FAZLA} karakter olabilir.`;
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(u)) {
    return "Kullanıcı adında yalnızca harf, rakam, boşluk ve . _ - olabilir.";
  }
  if (!/\p{L}/u.test(u)) return "Kullanıcı adında en az bir harf olmalı.";
  return null;
}

export function yasKontrol(ham: string): string | null {
  const a = ham.trim();
  if (!a) return null; // isteğe bağlı
  if (!/^\d{1,3}$/.test(a)) return "Yaş yalnızca rakamla yazılmalı (ör. 25).";
  const n = Number(a);
  if (n < YAS_EN_AZ)
    return `Pollangu ${YAS_EN_AZ} yaş ve üzeri içindir. ${YAS_EN_AZ} yaşından küçüksen hesap açamazsın; giriş yapmadan çalışmaya devam edebilirsin.`;
  if (n > YAS_EN_FAZLA) return `Yaş ${YAS_EN_AZ} ile ${YAS_EN_FAZLA} arasında olmalı.`;
  return null;
}

export function meslekKontrol(ham: string): string | null {
  const j = bosluklariDuzelt(ham);
  if (!j) return null; // isteğe bağlı
  if ([...j].length < MESLEK_EN_AZ) return `Meslek en az ${MESLEK_EN_AZ} harf olmalı.`;
  if ([...j].length > MESLEK_EN_FAZLA) return `Meslek en fazla ${MESLEK_EN_FAZLA} karakter olabilir.`;
  if (/\p{N}/u.test(j)) return "Meslekte rakam olamaz.";
  if (!/^\p{L}[\p{L}\p{M} .'’&/-]*$/u.test(j)) return "Meslekte yalnızca harf, boşluk ve . ' - / & olabilir.";
  return null;
}

/** Profil formunu doğrular; geçerliyse temizlenmiş (boşlukları düzeltilmiş) profili döner. */
export function profilKontrol(ham: { u: string; a?: string; j?: string }): ProfilSonucu {
  const hatalar: ProfilHatalari = {};
  const hu = adKontrol(ham.u);
  const ha = yasKontrol(ham.a ?? "");
  const hj = meslekKontrol(ham.j ?? "");
  if (hu) hatalar.u = hu;
  if (ha) hatalar.a = ha;
  if (hj) hatalar.j = hj;
  if (hu || ha || hj) return { tamam: false, hatalar };
  const profil: Profil = { u: bosluklariDuzelt(ham.u) };
  const a = (ham.a ?? "").trim();
  const j = bosluklariDuzelt(ham.j ?? "");
  if (a) profil.a = String(Number(a));
  if (j) profil.j = j;
  return { tamam: true, profil };
}
