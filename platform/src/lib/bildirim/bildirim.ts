/**
 * Web push bildirimlerinin saf kuralları (sunucu ve istemci ortak; Firebase'e dokunmaz).
 * Gönderim `sunucu.ts`'te, abonelik istemcide (`app/app/_uyg/bildirim.ts`).
 *
 * Firestore:
 * - `users/{uid}/bildirim/ayar`  { c: { <cihaz>: { t: FCM belirteci, z: ms } } } — yalnız sahibi okur/yazar.
 * - `users/{uid}/bildirim/durum` { h: son hatırlatma günü, o: son sabah bildirimi günü } — yalnız sunucu yazar.
 *
 * Sabah bildirimi: özel gün başlıyorsa o günün rozeti; pazartesi ayrıca geçen haftanın rozetleri
 * (Zirve, Podyum, Yükselen Filiz, Tam Hafta). İkisi aynı güne düşerse tek mesajda birleşir.
 */
import { cevir, type ArayuzDili } from "@/lib/arayuz/dil";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { seriKorumaMesaji, seriTehlikesi } from "@/lib/ogrenme/seriKoruma";
import type { HaftaSirasi } from "@/lib/lig/lig";
import { suregelenSeri as seriSuruyor } from "@/lib/ogrenme/ilerleme";
import { ROZETLER, isoHafta, pencerede, rozetBul, rozetleriDenetle, type Rozet } from "@/lib/rozet/rozet";
import { gecenHaftaLigi } from "@/lib/rozet/rozetKaydi";
import type { Istat } from "@/lib/uygulama/istat";

/** Firebase konsolu → Cloud Messaging → Web Push sertifikası (herkese açık anahtar; sır değildir). */
export const VAPID_ANAHTARI = "BBLl9ez7AGDQNn8CfLO9m3erDtia-VU4de1B2Okr8eysw84rAxkip-17BCQ4hIa6KX5NOyXLwzEfQLkTdcM6jac";

/** Bir hesapta en fazla bu kadar cihaz abone olur (kural da aynı sınırı uygular). */
export const AZAMI_CIHAZ = 10;
export const AZAMI_BELIRTEC = 1000;

/** Bildirime dokununca açılan sayfa. */
export const BILDIRIM_BAGLANTISI = "/app";

export type Cihaz = { t: string; z: number };
export type BildirimAyari = { c?: Record<string, Cihaz> };
/** Son gönderimler: h akşam günü, o sabah günü, d son "Yenilikler" duyurusunun kimliği. */
/** Son gönderim günleri: h akşam, o sabah, d duyuru kimliği, g push geri çağırma, e e-posta geri çağırma. */
export type BildirimDurumu = { h?: string; o?: string; d?: string; g?: string; e?: string };
export type Mesaj = { baslik: string; govde: string };
/** Yönetim paneli için kullanıcı başına abonelik özeti (ilk/son: cihazların açılış zamanı, ms). */
export type BildirimKaydi = { cihaz: number; ilk: number | null; son: number | null; durum: BildirimDurumu };

const GUN_MS = 864e5;
const gunNo = (tarih: string) => Math.round(Date.parse(tarih + "T00:00:00Z") / GUN_MS);
const tarih = (gun: number) => new Date(gun * GUN_MS).toISOString().slice(0, 10);
/** "YYYY-AA-GG" + n gün. */
export const gunEkle = (t: string, n: number) => tarih(gunNo(t) + n);

/** Belgedeki geçerli cihaz belirteçleri (bozuk girdiler atlanır). */
export function belirtecler(ayar: unknown): { cihaz: string; t: string }[] {
  const c = (ayar as BildirimAyari | undefined)?.c;
  if (!c || typeof c !== "object") return [];
  return Object.entries(c)
    .filter(([, v]) => v && typeof v.t === "string" && v.t.length > 0 && v.t.length <= AZAMI_BELIRTEC)
    .map(([cihaz, v]) => ({ cihaz, t: v.t }));
}

/**
 * Akşam hatırlatmasında sayılacak seri: bugün çalışmamış kullanıcının serisi ancak dün
 * çalıştıysa hâlâ sürüyordur; daha eskiyse seri bozulmuştur (0).
 */
export function suregelenSeri(streak: { n?: number; last?: string; d?: string } | undefined, bugun: string): number {
  if (!streak?.last || typeof streak.n !== "number") return 0;
  // Dün kaçırıldıysa ve seri dondurma dünü kapatabiliyorsa seri hâlâ sürüyor (bkz. ilerleme.ts).
  return seriSuruyor({ n: streak.n, last: streak.last, d: typeof streak.d === "string" ? streak.d : undefined }, bugun);
}

/** Sunucudan gelen seri kaydını ilerleme biçimine indirir. */
const temizSeri = (streak: { n?: number; last?: string; d?: string } | undefined) =>
  streak?.last && typeof streak.n === "number"
    ? { n: streak.n, last: streak.last, ...(typeof streak.d === "string" ? { d: streak.d } : {}) }
    : undefined;

/** O gün çalıştı mı (seri bugün sayıldı mı)? */
export const bugunCalistiMi = (streak: { last?: string } | undefined, bugun: string) => streak?.last === bugun;

const SERILI: [string, string][] = [
  ["💧 {n} günlük serin bekliyor", "Bugün bir yaprak sula, serin bozulmasın."],
  ["Bahçen susadı 🌱", "{n} gündür buradasın. Bugün de 5 dakika ayır, serin devam etsin."],
  ["Serin tehlikede 💧", "Gün bitmeden bir çiçek aç, {n} günlük emeğin korunsun."],
];
const SERISIZ: [string, string][] = [
  ["Bahçen seni bekliyor 🌸", "Bugün birkaç yaprak sulamaya ne dersin? 5 dakika yeter."],
  ["Bir çiçek, birkaç cümle 🌱", "Kaldığın yerden devam et, yeni kelimeler seni bekliyor."],
  ["Pollangu'dan selam ☀️", "Bugünkü güneşini topladın mı? Hadi bir çiçek açalım."],
];
/** Susayan çiçek varsa (bkz. `lib/ogrenme/solma.ts`) akşam hatırlatmasının gövdesi bununla değişir. */
const SUSAYAN: [string, string][] = [
  ["Bahçende {s} çiçek susadı 💧", "Birkaç yaprak sula, çiçeklerin yeniden canlansın."],
  ["{s} çiçeğin seni bekliyor 💧", "Bir süredir tekrar etmedin. 5 dakikalık bir tekrar onları canlandırır."],
];
const SUSAYAN_SERILI: [string, string] = [
  "💧 {n} günlük serin ve {s} susamış çiçeğin var",
  "Bugün birkaç yaprak sula: hem serin sürsün hem çiçeklerin canlansın.",
];

const OZEL_GUN: [string, string] = [
  "Bugün {gun} 🎉",
  "Bugüne özel {rozet} rozeti seni bekliyor. Bir çiçek açman yeter!",
];

/** Metni abonenin diline çevirip doldurur (İngilizcesi `lib/arayuz/en.ts`'te). */
const doldur = (s: string, d: Record<string, string | number>, dil: ArayuzDili = "tr") => cevir(s, dil, d);

/**
 * Akşam hatırlatması. Metin her gün listede sırayla değişir; seri 2+ ise seri metinleri.
 * Susayan çiçek (`susayan`) varsa onları anan metin seçilir.
 */
export function hatirlatmaMesaji(seri: number, bugun: string, susayan = 0, dil: ArayuzDili = "tr"): Mesaj {
  if (susayan > 0) {
    const [b, g] =
      seri >= 2 ? SUSAYAN_SERILI : SUSAYAN[((gunNo(bugun) % SUSAYAN.length) + SUSAYAN.length) % SUSAYAN.length]!;
    const d = { n: seri, s: susayan };
    return { baslik: doldur(b, d, dil), govde: doldur(g, d, dil) };
  }
  const liste = seri >= 2 ? SERILI : SERISIZ;
  const [b, g] = liste[((gunNo(bugun) % liste.length) + liste.length) % liste.length]!;
  return { baslik: doldur(b, { n: seri }, dil), govde: doldur(g, { n: seri }, dil) };
}

/** Özel günlerin bildirimde geçen adları (rozet kimliği → gün). */
export const OZEL_GUN_ADLARI: Record<string, string> = {
  "yilbasi-cicegi": "yılbaşı gecesi",
  "anadil-cicegi": "Dünya Anadili Günü",
  "kalpli-cicek": "Sevgililer Günü",
  "bayram-sekeri": "Ramazan Bayramı",
  "cocuk-bahcesi": "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı",
  "bayram-bahcesi": "Kurban Bayramı",
  "dayanisma-cicegi": "Emek ve Dayanışma Günü",
  "genc-filiz": "19 Mayıs Gençlik ve Spor Bayramı",
  "birlik-bahcesi": "Demokrasi ve Millî Birlik Günü",
  "zafer-defnesi": "Zafer Bayramı",
  "diller-bahcesi": "Avrupa Diller Günü",
  "cumhuriyet-cicegi": "Cumhuriyet Bayramı",
  "ogretmenime-cicek": "Öğretmenler Günü",
  "pollangu-pastasi": "Pollangu'nun doğum günü",
};

/**
 * Bugün başlayan özel gün rozeti: penceresi bugünü kapsayıp dünü kapsamayan ilk rozet.
 * Böylece birkaç günlük bayramlarda bildirim yalnız ilk gün gider.
 */
export function bugunBaslayanOzelGun(bugun: string, rozetler: Rozet[] = ROZETLER): Rozet | undefined {
  const dun = gunEkle(bugun, -1);
  return rozetler.find(
    (r) => r.type === "ozelgun" && r.rule.window && pencerede(r.rule.window, bugun) && !pencerede(r.rule.window, dun),
  );
}

export function ozelGunMesaji(r: Rozet, dil: ArayuzDili = "tr"): Mesaj {
  const d = { gun: cevir(OZEL_GUN_ADLARI[r.id] ?? r.name, dil), rozet: cevir(r.name, dil) };
  return { baslik: doldur(OZEL_GUN[0], d, dil), govde: doldur(OZEL_GUN[1], d, dil) };
}

/* ---- Pazartesi: geçen haftanın rozetleri ---- */

/** Bildirimde öncelik sırası (başlık ilk rozetten). */
export const HAFTALIK_ROZETLER = ["zirve-cicegi", "podyum-cicegi", "yukselen-filiz", "tam-hafta"] as const;

/** Pazartesi mi ("YYYY-AA-GG")? */
export const pazartesiMi = (bugun: string) => new Date(bugun + "T12:00:00Z").getUTCDay() === 1;

export type HaftalikAday = { ids: string[]; sira?: number; kazanc?: number };

/**
 * Pazartesi sabahı bir abonenin geçen haftada kazandığı ve henüz almadığı rozetler. Kurallar
 * uygulamadaki pazartesi denetimiyle aynıdır (rozetleriDenetle). Uygulama bu haftanın denetimini
 * zaten yaptıysa (`w` bu hafta) ya da hiç yapmadıysa (`w` yok: ilk açılış rozet vermez) boş döner.
 * Etkin gün = günlük istatistikte XP ya da cevap olan gün.
 */
export function haftalikAday(
  g: { istat?: Istat; w?: string; lig?: HaftaSirasi[] },
  bugun: string,
): HaftalikAday | undefined {
  if (!pazartesiMi(bugun) || !g.w || g.w === isoHafta(new Date(bugun + "T12:00:00Z"))) return undefined;
  const gecenPzt = gunNo(bugun) - 7;
  let weekActiveDays = 0;
  for (let d = gecenPzt; d < gecenPzt + 7; d++) {
    const v = g.istat?.[String(d)];
    if (v && ((v.x ?? 0) > 0 || Object.keys(v.b ?? {}).length)) weekActiveDays++;
  }
  const lig = gecenHaftaLigi(g.lig, gecenPzt);
  const ids = rozetleriDenetle({ today: bugun, weekActiveDays, ...lig }, "pazartesi");
  if (!ids.length) return undefined;
  ids.sort(
    (a, b) =>
      HAFTALIK_ROZETLER.indexOf(a as (typeof HAFTALIK_ROZETLER)[number]) -
      HAFTALIK_ROZETLER.indexOf(b as (typeof HAFTALIK_ROZETLER)[number]),
  );
  return { ids, sira: lig.weekRankFinal, kazanc: lig.weekRankGain };
}

const HAFTALIK_MESAJ: Record<string, [string, string]> = {
  "zirve-cicegi": ["Zirve Çiçeği senin! 🏔️", "Geçen haftayı ligde 1. bitirdin."],
  "podyum-cicegi": ["Podyum Çiçeği senin! 🏅", "Geçen haftayı ligde {sira}. bitirdin."],
  "yukselen-filiz": ["Yükselen Filiz 🌱", "Geçen hafta ligde {kazanc} basamak yükseldin."],
  "tam-hafta": ["Tam Hafta! 🌸", "Geçen hafta 7 günün hepsinde bahçeni suladın."],
};

/** "A", "A ve B", "A, B ve C" (İngilizcede "and"). */
const listele = (l: string[], dil: ArayuzDili = "tr") =>
  l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} ${dil === "en" ? "and" : "ve"} ${l.at(-1)}`;

/**
 * Pazartesi mesajı: başlık en değerli rozetten; birden çok rozet varsa hepsi sayılır. Aynı gün
 * özel gün de başlıyorsa gövdeye eklenir (kullanıcıya sabah tek bildirim gider).
 */
export function haftalikMesaj(a: HaftalikAday, ozelGun?: Rozet, dil: ArayuzDili = "tr"): Mesaj {
  const ilk = a.ids[0]!;
  const [b, g] = HAFTALIK_MESAJ[ilk] ?? [rozetBul(ilk)?.name ?? "Yeni rozet", ""];
  const d = { sira: a.sira ?? "", kazanc: a.kazanc ?? "" };
  const ad = (i: string) => cevir(rozetBul(i)?.name ?? i, dil);
  let govde =
    a.ids.length > 1
      ? doldur("Geçen hafta {n} rozet kazandın: {liste}.", { n: a.ids.length, liste: listele(a.ids.map(ad), dil) }, dil)
      : doldur(g, d, dil);
  govde += cevir(" Rozetini almak için uygulamayı aç.", dil);
  if (ozelGun)
    govde += doldur(
      " Bugün ayrıca {gun}: bir çiçek aç, {rozet} da senin olsun!",
      { gun: cevir(OZEL_GUN_ADLARI[ozelGun.id] ?? ozelGun.name, dil), rozet: cevir(ozelGun.name, dil) },
      dil,
    );
  return { baslik: doldur(b, d, dil), govde };
}

export type Abone = {
  uid: string;
  belirtecler: { cihaz: string; t: string }[];
  durum: BildirimDurumu;
  streak?: { n?: number; last?: string; d?: string };
  /** Etkin dildeki susayan/solan çiçek sayısı (akşam hatırlatması için, sunucu doldurur). */
  susayan?: number;
  /** Pazartesi sabahı: geçen haftanın henüz alınmamış rozetleri (sunucu doldurur). */
  haftalik?: HaftalikAday;
  /** Bildirim dili: ana dili İngilizce olana (`native: "en"`) İngilizce. */
  dil?: ArayuzDili;
};
export type Gonderim = { uid: string; mesaj: Mesaj };

/**
 * Akşam (19:00): bugün çalışmamış ve bugün hatırlatma almamış abonelere birer mesaj. Bugün
 * yönetim panelinden geri çağrılmış olana (`durum.g`) gitmez: günde tek hatırlatma.
 * Sabah özel gün bildirimi almış olmak bunu değiştirmez.
 */
export function aksamGonderimleri(aboneler: Abone[], bugun: string): Gonderim[] {
  return aboneler
    .filter(
      (a) => a.belirtecler.length && a.durum.h !== bugun && a.durum.g !== bugun && !bugunCalistiMi(a.streak, bugun),
    )
    .map((a) => {
      // Seri ≥3 ise seri koruma metni: seri bu gece biter mi, dondurma kurtarır mı (bkz. seriKoruma.ts).
      const tehlike = ozellikAcik("seriKoruma") ? seriTehlikesi(temizSeri(a.streak), bugun) : null;
      return {
        uid: a.uid,
        mesaj: tehlike
          ? seriKorumaMesaji(tehlike, a.dil)
          : hatirlatmaMesaji(suregelenSeri(a.streak, bugun), bugun, a.susayan ?? 0, a.dil),
      };
    });
}

/**
 * Sabah (10:00), bugün henüz sabah bildirimi almamış abonelere: geçen haftanın rozeti varsa onun
 * mesajı (özel gün de varsa içinde), yoksa bugün başlayan özel günün mesajı.
 */
export function sabahGonderimleri(aboneler: Abone[], bugun: string, rozetler: Rozet[] = ROZETLER): Gonderim[] {
  const r = bugunBaslayanOzelGun(bugun, rozetler);
  const out: Gonderim[] = [];
  for (const a of aboneler) {
    if (!a.belirtecler.length || a.durum.o === bugun) continue;
    if (a.haftalik?.ids.length) out.push({ uid: a.uid, mesaj: haftalikMesaj(a.haftalik, r, a.dil) });
    else if (r) out.push({ uid: a.uid, mesaj: ozelGunMesaji(r, a.dil) });
  }
  return out;
}

/** FCM'nin "bu belirteç artık geçersiz" hataları: bu belirteçler silinir. */
export const GECERSIZ_BELIRTEC_HATALARI = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

/** iPhone/iPad: web push yalnız ana ekrana eklenmiş (standalone) uygulamada çalışır. */
export function iosMu(ua: string, dokunmaNoktasi = 0): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dokunmaNoktasi > 1);
}

/**
 * Vercel Cron isteği mi? Vercel her cron isteğine `Authorization: Bearer <CRON_SECRET>` ekler.
 * Sır tanımlı değilse (ya da 16 karakterden kısaysa) hiçbir istek kabul edilmez.
 */
export function cronYetkili(baslik: string | null, sir: string | undefined): boolean {
  if (!sir || sir.length < 16 || !baslik) return false;
  const beklenen = `Bearer ${sir}`;
  if (baslik.length !== beklenen.length) return false;
  let fark = 0;
  for (let i = 0; i < beklenen.length; i++) fark |= baslik.charCodeAt(i) ^ beklenen.charCodeAt(i);
  return fark === 0;
}

/**
 * "Yenilikler" duyurusu: bu duyuruyu henüz almamış her aboneye bir mesaj. Ana dili İngilizce olana
 * duyurunun İngilizcesi (`en`) gider; İngilizcesi yoksa ona gönderilmez.
 */
export function duyuruGonderimleri(
  aboneler: Abone[],
  duyuru: { id: string; baslik: string; govde: string; en?: Mesaj },
): Gonderim[] {
  return aboneler
    .filter((a) => a.durum.d !== duyuru.id && (a.dil !== "en" || duyuru.en))
    .map((a) => ({
      uid: a.uid,
      mesaj: a.dil === "en" ? duyuru.en! : { baslik: duyuru.baslik, govde: duyuru.govde },
    }));
}

/** "Şimdi değil" denince öneri kartı bu kadar gün gizlenir; bu kadar kez reddedilince bir daha çıkmaz. */
export const ONERI_ARA_GUN = 7;
export const ONERI_AZAMI_RED = 2;
export type OneriKaydi = { g: number; n: number };

/**
 * "Akşam hatırlatayım mı?" kartı: girişli, ilk çiçeğini açmış, tarayıcısı web push gösterebilen
 * ve bildirimi açmamış (izni de reddetmemiş) kullanıcıya. İzin yalnız karttaki düğmeye dokununca istenir.
 */
export function oneriGosterilsinMi(d: {
  girisli: boolean;
  cicekActi: boolean;
  destek: "var" | "yok" | "ios-ana-ekran";
  acik: boolean;
  izin: "default" | "granted" | "denied";
  red: OneriKaydi | null;
  gun: number;
}): boolean {
  if (!d.girisli || !d.cicekActi || d.destek !== "var" || d.acik || d.izin === "denied") return false;
  if (!d.red) return true;
  return d.red.n < ONERI_AZAMI_RED && d.gun - d.red.g >= ONERI_ARA_GUN;
}

/**
 * Yönetim panelinden kullanıcıya giden gönderimler (duyuru, geri çağırma) yalnız canlı sitede:
 * önizlemeler de canlı veritabanına bağlı, oradan gerçek kullanıcıya bildirim gitmemeli.
 * Vercel dışında (yerel geliştirme) servis hesabı varsa izinli.
 */
export const gonderimOrtamiUygunMu = (vercelOrtami: string | undefined) =>
  !vercelOrtami || vercelOrtami === "production";
