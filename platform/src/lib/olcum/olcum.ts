/*
 * Büyüme hunisi sayacı (ücretsiz, kişisel veri yok). Uygulama birkaç adımı sunucuya bildirir
 * (`/api/olay`); sunucu yalnız günlük toplamı artırır: `olcum/{YYYY-AA-GG}` belgesinde
 * `s.{olay|değer}` → sayı. Kullanıcı kimliği, e-posta, ad, IP ya da cihaz kimliği saklanmaz.
 * Firestore kuralına göre bu koleksiyon istemciye kapalıdır; yalnız sunucu (firebase-admin) yazar.
 *
 * Bir kez sayılan adımlar cihazda `pl-olcum` anahtarıyla hatırlanır: dil seçimi, seviye testi ve ilk
 * çiçek cihaz + dil başına (`dilBasinaBirKez`), ertesi gün dönüş ve Kovan/YDS/TOEFL/IELTS'e ilk giriş cihaz
 * başına. Yalnız production yazar (önizleme sayaca karışmaz). Kaynak (UTM) ilk ziyarette `pl-kaynak`ta saklanır; kayıt
 * olayının değerine tamamı ("kaynak/ortam/kampanya") yazılır. Huni adımları (`KAYNAKLI_OLAYLAR`)
 * ayrıca yalnız utm_source'a göre `k.{olay|kaynak}` sayacında da artırılır (kaynak yoksa "yok").
 */

export const OLAYLAR = [
  "dil_secti",
  "dil_degistirdi",
  "test_basladi",
  "test_bitti",
  "ilk_cicek_basladi",
  "ilk_cicek_bitti",
  "cicek_bitti",
  "kayit_oldu",
  "kayit_yontemi",
  "giris_yapti",
  "ertesi_gun_dondu",
  "kovan_ilk",
  "yds_ilk",
  "toefl_ilk",
  "ielts_ilk",
  "ielts_academic_ilk",
] as const;
export type OlayAdi = (typeof OLAYLAR)[number];

export const OLAY_ADI: Record<OlayAdi, string> = {
  dil_secti: "Dil seçti",
  dil_degistirdi: "Profil'den dil değiştirdi",
  test_basladi: "Seviye testine başladı",
  test_bitti: "Seviye testini bitirdi",
  ilk_cicek_basladi: "İlk çiçeğe başladı",
  ilk_cicek_bitti: "İlk çiçeği bitirdi",
  cicek_bitti: "Çiçek bitirdi",
  kayit_oldu: "Kayıt oldu",
  kayit_yontemi: "Kayıt yöntemi",
  giris_yapti: "Giriş yaptı",
  ertesi_gun_dondu: "Ertesi gün döndü (D1)",
  kovan_ilk: "Kovan'a ilk giriş",
  yds_ilk: "YDS Bahçesi'ne ilk giriş",
  toefl_ilk: "TOEFL Bahçesi'ne ilk giriş",
  ielts_ilk: "IELTS Bahçesi'ne ilk giriş",
  ielts_academic_ilk: "IELTS Academic sekmesine ilk giriş",
};

/**
 * Giriş/kayıt yöntemi değeri (kişisel veri yok): "google" ya da "eposta", Android/iOS uygulamasında
 * sonuna "_uygulama". Firebase sağlayıcı kimliğinden ("google.com", "password") çıkarılır.
 */
export function girisYontemi(saglayici: string | null | undefined, uygulama: boolean): string {
  const y = saglayici === "google.com" ? "google" : saglayici === "password" ? "eposta" : "diger";
  return uygulama ? `${y}_uygulama` : y;
}

/** Değer: küçük harf, rakam, `_`, `-`, `/`, `.` yok (Firestore alan yolu), en fazla 60 karakter. */
export function degerSuz(ham: unknown, enCok = 60): string {
  if (typeof ham !== "string") return "";
  return ham
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9_\-/]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, enCok);
}

/** Kaynağa göre de sayılan huni adımları (sırasıyla). */
export const KAYNAKLI_OLAYLAR = [
  "dil_secti",
  "test_basladi",
  "test_bitti",
  "ilk_cicek_basladi",
  "ilk_cicek_bitti",
  "kayit_oldu",
  "ertesi_gun_dondu",
] as const satisfies readonly OlayAdi[];

/** Kaynak (utm_source): `degerSuz` kuralı, en fazla 30 karakter, `/` yok; boşsa "yok". */
export function kaynakSuz(ham: unknown): string {
  return degerSuz(ham, 30).replace(/\//g, "_") || "yok";
}

/** Sunucuya gelen gövdeyi doğrular; bilinmeyen olay ya da bozuk gövde `null`. */
export function olayCoz(govde: unknown): { ad: OlayAdi; deger: string; kaynak: string } | null {
  if (!govde || typeof govde !== "object") return null;
  const { ad, deger, k } = govde as { ad?: unknown; deger?: unknown; k?: unknown };
  if (typeof ad !== "string" || !(OLAYLAR as readonly string[]).includes(ad)) return null;
  return { ad: ad as OlayAdi, deger: degerSuz(deger), kaynak: kaynakSuz(k) };
}

/** Kaynak sayacı anahtarı (`k` haritasında); huni adımı değilse `null`. */
export function kaynakAnahtari(ad: OlayAdi, kaynak: string): string | null {
  return (KAYNAKLI_OLAYLAR as readonly string[]).includes(ad) ? `${ad}|${kaynakSuz(kaynak)}` : null;
}

/** Vercel'de yalnız production yazar; Vercel dışında (yerel, test) yönetici bilgisi varsa yazar. */
export const olcumYazilsinMi = (vercelOrtami: string | undefined) => !vercelOrtami || vercelOrtami === "production";

/** Sayaç anahtarı: "kayit_oldu|google/cpc/kis" ya da yalnız "giris_yapti". */
export const sayacAnahtari = (ad: OlayAdi, deger: string) => (deger ? `${ad}|${deger}` : ad);

/** Anahtarı geri ayırır. */
export function anahtarCoz(k: string): { ad: string; deger: string } {
  const i = k.indexOf("|");
  return i < 0 ? { ad: k, deger: "" } : { ad: k.slice(0, i), deger: k.slice(i + 1) };
}

/** Türkiye saatine göre gün (YYYY-AA-GG). */
export function trGunu(t: Date): string {
  return new Date(t.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
}

/** Bir sonraki takvim günü (YYYY-AA-GG). */
export function sonrakiGun(gun: string): string {
  return new Date(Date.parse(`${gun}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

export type Kaynak = { s: string; m: string; c: string };

/** Adresteki utm_source / utm_medium / utm_campaign; hiçbiri yoksa `null`. */
export function utmOku(adres: string): Kaynak | null {
  let u: URL;
  try {
    u = new URL(adres);
  } catch {
    return null;
  }
  const al = (k: string) => degerSuz(u.searchParams.get(k), 30).replace(/\//g, "_");
  const k = { s: al("utm_source"), m: al("utm_medium"), c: al("utm_campaign") };
  return k.s || k.m || k.c ? k : null;
}

/** Kayıt olayının değeri: "kaynak/ortam/kampanya" (boş olan "-"); kaynak yoksa "yok". */
export const kaynakDegeri = (k: Kaynak | null) => (k ? `${k.s || "-"}/${k.m || "-"}/${k.c || "-"}` : "yok");

/** Cihazda tutulan ölçüm durumu. */
export type OlcumDurumu = {
  /** Bir kez gönderilen olaylar. */
  b?: string[];
  /** İlk çalışma günü (D1 için). */
  i?: string;
  /** Dil başına bilinen tamamlanmış çiçek sayısı (yeni bitenleri saymak için). */
  c?: Record<string, number>;
};

/** Cihaz + dil başına bir kez sayılan olayın `b` listesindeki adı: "ilk_cicek_basladi:es". */
export const dilAnahtari = (ad: OlayAdi, dil: string) => `${ad}:${dil}`;

/** Eskiden cihaz başına bir kez (dilsiz) sayılan olaylar; geçişte o anki dile aktarılır. */
const DILSIZ_ESKI: readonly string[] = ["ilk_cicek_basladi", "ilk_cicek_bitti"];

/**
 * Cihaz + dil başına bir kez: bu dilde daha önce sayıldıysa `gonder: false`. Geçiş: eski sürümün dilsiz
 * kaydı ("ilk_cicek_basladi") varsa, ilk gözlemde o anki dile sayılmış kabul edilir (yeniden gönderilmez)
 * ve dilsiz kayıt kalkar; o kişi büyük olasılıkla aynı dilde başlamıştır. Öbür diller artık ayrıca sayılır.
 */
export function dilBasinaBirKez(d: OlcumDurumu, ad: OlayAdi, dil: string): { durum: OlcumDurumu; gonder: boolean } {
  const b = d.b ?? [];
  const anahtar = dilAnahtari(ad, dil);
  if (b.includes(anahtar)) return { durum: d, gonder: false };
  if (DILSIZ_ESKI.includes(ad) && b.includes(ad))
    return { durum: { ...d, b: [...b.filter((x) => x !== ad), anahtar] }, gonder: false };
  return { durum: { ...d, b: [...b, anahtar] }, gonder: true };
}

/**
 * Çalışılan günden ertesi gün dönüşü çıkarır: ilk gün kaydedilir; tam ertesi gün çalışılırsa
 * bir kez `ertesi_gun_dondu`.
 */
export function calismaGunu(d: OlcumDurumu, gun: string): { durum: OlcumDurumu; olay: boolean } {
  if (!d.i) return { durum: { ...d, i: gun }, olay: false };
  const bir = d.b?.includes("ertesi_gun_dondu");
  if (!bir && gun === sonrakiGun(d.i)) return { durum: { ...d, b: [...(d.b ?? []), "ertesi_gun_dondu"] }, olay: true };
  return { durum: d, olay: false };
}

/**
 * Tamamlanan çiçek sayısı değişti: ilk gözlemde yalnız taban kaydedilir (eski kullanıcılar için
 * geçmiş sayılmaz); sonra artış kadar `cicek_bitti`, o dilde hiç çiçek bitirmemişken ilk bitişte bir de
 * `ilk_cicek_bitti` (dil başına bir kez; eski dilsiz kayıt bu dile aktarılır, bkz. `dilBasinaBirKez`).
 */
export function cicekSayisi(
  d: OlcumDurumu,
  dil: string,
  sayi: number,
): { durum: OlcumDurumu; yeni: number; ilk: boolean } {
  const onceki = d.c?.[dil];
  const durum = { ...d, c: { ...d.c, [dil]: sayi } };
  if (onceki === undefined) return { durum, yeni: 0, ilk: false };
  if (sayi <= onceki) return { durum: sayi === onceki ? d : durum, yeni: 0, ilk: false };
  const yeni = Math.min(sayi - onceki, 20);
  if (onceki !== 0) return { durum, yeni, ilk: false };
  const bk = dilBasinaBirKez(durum, "ilk_cicek_bitti", dil);
  return { durum: bk.durum, yeni, ilk: bk.gonder };
}

export type OlcumGunu = { gun: string; s: Record<string, number>; k?: Record<string, number> };
export type HuniSatiri = { ad: OlayAdi; toplam: number; kirilim: { deger: string; sayi: number }[] };

/** Günlük belgelerden olay başına toplam ve değer kırılımı (çoktan aza); huni sırasıyla. */
export function huniOzeti(gunler: OlcumGunu[]): HuniSatiri[] {
  const t = new Map<string, Map<string, number>>();
  for (const g of gunler)
    for (const [k, n] of Object.entries(g.s ?? {})) {
      if (typeof n !== "number") continue;
      const { ad, deger } = anahtarCoz(k);
      const m = t.get(ad) ?? new Map<string, number>();
      m.set(deger, (m.get(deger) ?? 0) + n);
      t.set(ad, m);
    }
  return OLAYLAR.map((ad) => {
    const m = t.get(ad) ?? new Map<string, number>();
    const kirilim = [...m]
      .filter(([d]) => d)
      .map(([deger, sayi]) => ({ deger, sayi }))
      .sort((a, b) => b.sayi - a.sayi || a.deger.localeCompare(b.deger));
    return { ad, toplam: [...m.values()].reduce((a, b) => a + b, 0), kirilim };
  });
}

export type KaynakSatiri = { kaynak: string; sayilar: Record<(typeof KAYNAKLI_OLAYLAR)[number], number> };

/**
 * Huni adımlarının kaynağa (utm_source) göre toplamı; en çok dil seçen kaynak başta. Kaynak sayacı
 * 2026-12-26'da başladı, öncesindeki günlerde `k` yoktur.
 */
export function kaynakHunisi(gunler: OlcumGunu[]): KaynakSatiri[] {
  const t = new Map<string, KaynakSatiri["sayilar"]>();
  for (const g of gunler)
    for (const [anahtar, n] of Object.entries(g.k ?? {})) {
      if (typeof n !== "number") continue;
      const { ad, deger } = anahtarCoz(anahtar);
      if (!(KAYNAKLI_OLAYLAR as readonly string[]).includes(ad) || !deger) continue;
      const m = t.get(deger) ?? (Object.fromEntries(KAYNAKLI_OLAYLAR.map((o) => [o, 0])) as KaynakSatiri["sayilar"]);
      m[ad as keyof KaynakSatiri["sayilar"]] += n;
      t.set(deger, m);
    }
  return [...t]
    .map(([kaynak, sayilar]) => ({ kaynak, sayilar }))
    .sort(
      (a, b) =>
        b.sayilar.dil_secti - a.sayilar.dil_secti ||
        b.sayilar.ilk_cicek_basladi - a.sayilar.ilk_cicek_basladi ||
        a.kaynak.localeCompare(b.kaynak),
    );
}
