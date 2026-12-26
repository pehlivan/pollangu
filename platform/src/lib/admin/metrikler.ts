import type { Beceri } from "@/lib/uygulama/kayit";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { HARF_BECERI } from "@/lib/uygulama/istat";
import {
  aralikIstat,
  bosBeceriToplam,
  beceriOranlari,
  sayacEkle,
  type BeceriToplam,
  type IcerikDizini,
  type KullaniciOzeti,
} from "./ozet";
import { haftaGunu, kova, kovaBasi, kovalar, kovaEtiketi, type Aralik } from "./zaman";

/**
 * Panelin bütün sayıları buradan gelir: yalnızca kullanıcı özetlerinden (gerçek veriden) hesaplanır.
 * Veri yoksa sıfır ya da `null` döner; hiçbir değer tahmin edilmez.
 */

export type Nokta = { etiket: string; deger: number; gun: number };

const say = <T>(liste: T[], f: (x: T) => boolean) => liste.reduce((n, x) => n + (f(x) ? 1 : 0), 0);
const ort = (toplam: number, n: number) => (n ? toplam / n : null);
const yuzde = (pay: number, payda: number) => (payda ? Math.round((pay / payda) * 1000) / 10 : null);

/** İstatistik (beceri kaydı) ilk hangi gün başladı; hiç yoksa `null`. */
export function istatBaslangici(liste: KullaniciOzeti[]): number | null {
  let en: number | null = null;
  for (const o of liste)
    for (const g of Object.keys(o.istat)) {
      const n = Number(g);
      if (en === null || n < en) en = n;
    }
  return en;
}

function seriOlustur(aralik: Aralik, katki: (ekle: (gun: number, n: number) => void) => void): Nokta[] {
  const k = kova(aralik);
  const basl = kovalar(aralik, k);
  const m = new Map(basl.map((b) => [b, 0]));
  katki((gun, n) => {
    if (gun < aralik.bas || gun > aralik.bit) return;
    const b = kovaBasi(gun, k);
    m.set(b, (m.get(b) ?? 0) + n);
  });
  return basl.map((b) => ({ gun: b, etiket: kovaEtiketi(b, k), deger: m.get(b) ?? 0 }));
}

/** Kovadaki tekil kullanıcı sayısı (haftalık/aylık kovada bir kullanıcı bir kez sayılır). */
function tekilSeri(aralik: Aralik, liste: KullaniciOzeti[], gunler: (o: KullaniciOzeti) => number[]): Nokta[] {
  const k = kova(aralik);
  const basl = kovalar(aralik, k);
  const m = new Map(basl.map((b) => [b, new Set<string>()]));
  for (const o of liste)
    for (const g of gunler(o)) {
      if (g < aralik.bas || g > aralik.bit) continue;
      m.get(kovaBasi(g, k))?.add(o.uid);
    }
  return basl.map((b) => ({ gun: b, etiket: kovaEtiketi(b, k), deger: m.get(b)?.size ?? 0 }));
}

/** İstatistikte öğrenme yapılmış günler. */
export const ogrenmeGunleri = (o: KullaniciOzeti) =>
  Object.entries(o.istat)
    .filter(([, v]) => (v.x ?? 0) > 0 || Object.values(v.b ?? {}).some((s) => s[0] + s[1] + s[2] > 0))
    .map(([g]) => Number(g));

export function genelBakis(liste: KullaniciOzeti[], aralik: Aralik, bugun: number) {
  const uzunluk = aralik.bit - aralik.bas + 1;
  const aralikta = (g: number | null) => g !== null && g >= aralik.bas && g <= aralik.bit;
  const aralikKayit = say(liste, (o) => aralikta(o.kayitGun));
  const oncekiKayit = say(
    liste,
    (o) => o.kayitGun !== null && o.kayitGun >= aralik.bas - uzunluk && o.kayitGun < aralik.bas,
  );
  const sonAktifIcinde = (n: number) => say(liste, (o) => o.sonAktifGun !== null && o.sonAktifGun > bugun - n);
  const bulutlu = liste.filter((o) => o.bulut);

  const istatBas = istatBaslangici(liste);
  let oturum = 0;
  let aralikXp = 0;
  let aralikYaprak = 0;
  const gunSayilari: number[] = [];
  for (const o of liste) {
    const a = aralikIstat(o.istat, aralik.bas, aralik.bit);
    aralikXp += a.xp;
    for (const b of BECERI_SIRASI) {
      oturum += a.beceri[b].baslanan;
      aralikYaprak += a.beceri[b].dogru + a.beceri[b].atlanan;
    }
    if (a.gun) gunSayilari.push(a.gun);
  }

  const serili = liste.filter((o) => o.seri > 0);
  const geriDonus = (n: number) => {
    const uygun = liste.filter((o) => o.kayitGun !== null && o.kayitGun <= bugun - n);
    return {
      oran: yuzde(
        say(uygun, (o) => o.sonAktifGun !== null && o.sonAktifGun >= o.kayitGun! + n),
        uygun.length,
      ),
      taban: uygun.length,
    };
  };

  return {
    kullanici: {
      toplam: liste.length,
      bugun: say(liste, (o) => o.kayitGun === bugun),
      son7: say(liste, (o) => o.kayitGun !== null && o.kayitGun > bugun - 7),
      son30: say(liste, (o) => o.kayitGun !== null && o.kayitGun > bugun - 30),
      aralik: aralikKayit,
      onceki: oncekiKayit,
      /** Önceki eşit uzunluktaki döneme göre yeni kayıt değişimi (%); önceki dönem 0 ise `null`. */
      artis: oncekiKayit ? Math.round(((aralikKayit - oncekiKayit) / oncekiKayit) * 1000) / 10 : null,
      dau: sonAktifIcinde(1),
      wau: sonAktifIcinde(7),
      mau: sonAktifIcinde(30),
      bugunCalisan: say(liste, (o) => o.sonOgrenmeGun === bugun),
      aktif: say(liste, (o) => o.durum === "aktif"),
      pasif: say(liste, (o) => o.durum === "pasif"),
      kapali: say(liste, (o) => o.durum === "kapali"),
      bulutlu: bulutlu.length,
      sonGirisler: [...liste]
        .filter((o) => o.sonGiris)
        .sort((a, b) => b.sonGiris! - a.sonGiris!)
        .slice(0, 8),
    },
    ogrenme: {
      yaprak: liste.reduce((t, o) => t + o.yaprak, 0),
      cicek: liste.reduce((t, o) => t + o.cicek, 0),
      xp: liste.reduce((t, o) => t + o.xp, 0),
      ortXp: ort(
        liste.reduce((t, o) => t + o.xp, 0),
        liste.length,
      ),
      ortGenelOran: ort(
        bulutlu.reduce((t, o) => t + o.genelOran, 0),
        bulutlu.length,
      ),
      ortSeviyeOrani: ort(
        bulutlu.reduce((t, o) => t + o.seviyeOrani, 0),
        bulutlu.length,
      ),
      istatBaslangici: istatBas,
      oturum,
      aralikXp,
      aralikYaprak,
      /** Aralıkta en az bir gün çalışanların ortalama çalışma günü (istatistik kaydından). */
      ortCalismaGunu: ort(
        gunSayilari.reduce((t, n) => t + n, 0),
        gunSayilari.length,
      ),
      ortSeri: ort(
        serili.reduce((t, o) => t + o.seri, 0),
        serili.length,
      ),
      enUzunSeri: liste.reduce((m, o) => Math.max(m, o.seri), 0),
      seriDagilimi: [
        { etiket: "Seri yok", deger: say(liste, (o) => o.seri === 0) },
        { etiket: "1 gün", deger: say(liste, (o) => o.seri === 1) },
        { etiket: "2–6 gün", deger: say(liste, (o) => o.seri >= 2 && o.seri <= 6) },
        { etiket: "7–29 gün", deger: say(liste, (o) => o.seri >= 7 && o.seri <= 29) },
        { etiket: "30+ gün", deger: say(liste, (o) => o.seri >= 30) },
      ],
      geriDonus: { g1: geriDonus(1), g7: geriDonus(7), g30: geriDonus(30) },
    },
    grafik: {
      kayit: seriOlustur(aralik, (ekle) => liste.forEach((o) => o.kayitGun !== null && ekle(o.kayitGun, 1))),
      toplamKullanici: (() => {
        const s = seriOlustur(aralik, (ekle) => liste.forEach((o) => o.kayitGun !== null && ekle(o.kayitGun, 1)));
        let t = say(liste, (o) => o.kayitGun !== null && o.kayitGun < aralik.bas);
        return s.map((n) => ({ ...n, deger: (t += n.deger) }));
      })(),
      ogrenen: tekilSeri(aralik, liste, ogrenmeGunleri),
      xp: seriOlustur(aralik, (ekle) =>
        liste.forEach((o) => Object.entries(o.istat).forEach(([g, v]) => ekle(Number(g), v.x ?? 0))),
      ),
      yaprak: seriOlustur(aralik, (ekle) =>
        liste.forEach((o) =>
          Object.entries(o.istat).forEach(([g, v]) =>
            Object.values(v.b ?? {}).forEach((s) => ekle(Number(g), s[0] + s[2])),
          ),
        ),
      ),
      sulama: seriOlustur(aralik, (ekle) =>
        liste.forEach((o) => Object.entries(o.sulama).forEach(([g, n]) => ekle(Number(g), n))),
      ),
    },
  };
}

/** Bitirme oranı bunun altında ve en az 3 kişinin başladığı çiçek "sorunlu" sayılır. */
export const SORUNLU_ORAN = 0.3;

export function ogrenmeAnalizi(liste: KullaniciOzeti[], dizin: IcerikDizini, bugun: number) {
  const seviyeDagilimi = dizin.seviyeler.map((s, i) => ({
    etiket: `${s.ad} (${s.cef})`,
    deger: say(liste, (o) => o.seviye === i),
    ulasan: say(liste, (o) => o.seviye >= i),
  }));

  const baslayan = new Array<number>(dizin.cicekler.length).fill(0);
  const biten = new Array<number>(dizin.cicekler.length).fill(0);
  for (const o of liste) {
    o.baslananCicekler.forEach((i) => baslayan[i]!++);
    o.bitenCicekler.forEach((i) => biten[i]!++);
  }
  const cicekSatirlari = dizin.cicekler.map((c, i) => ({
    ...c,
    seviyeAdi: dizin.seviyeler[c.seviye]!.ad,
    baslayan: baslayan[i]!,
    biten: biten[i]!,
    oran: baslayan[i] ? biten[i]! / baslayan[i]! : null,
  }));
  const baslanan = cicekSatirlari.filter((c) => c.baslayan > 0);

  // Bırakma noktası: 7+ gündür öğrenmeyen ama başlamış kullanıcıların en ileri çiçeği.
  const birakan = liste.filter((o) => o.yaprak > 0 && (o.sonOgrenmeGun === null || o.sonOgrenmeGun <= bugun - 7));
  const birakma = new Map<string, { ad: string; seviyeAdi: string; sira: number; n: number }>();
  for (const o of birakan) {
    if (!o.enIleri) continue;
    const id = `${o.enIleri.seviye}:${o.enIleri.sira}`;
    const m = birakma.get(id) ?? {
      ad: o.enIleri.ad,
      seviyeAdi: dizin.seviyeler[o.enIleri.seviye]!.ad,
      sira: o.enIleri.sira,
      n: 0,
    };
    m.n++;
    birakma.set(id, m);
  }

  // Haftanın günleri: beceri kaydındaki çalışma günleri.
  const haftaIstat = new Array<number>(7).fill(0);
  for (const o of liste) for (const g of ogrenmeGunleri(o)) haftaIstat[haftaGunu(g)]!++;

  const xpKovalari: [string, number, number][] = [
    ["0", 0, 0],
    ["1–99", 1, 99],
    ["100–299", 100, 299],
    ["300–599", 300, 599],
    ["600–999", 600, 999],
    ["1.000–2.999", 1000, 2999],
    ["3.000+", 3000, Infinity],
  ];

  // Son 30 gün: günlük ortalama öğrenen ve yaprak (istatistik kaydı olan günler üzerinden).
  const son30 = new Map<number, { k: Set<string>; y: number }>();
  for (const o of liste)
    for (const [g, v] of Object.entries(o.istat)) {
      const n = Number(g);
      if (n <= bugun - 30) continue;
      const m = son30.get(n) ?? { k: new Set(), y: 0 };
      const y = Object.values(v.b ?? {}).reduce((t, s) => t + s[0] + s[2], 0);
      if (y > 0 || (v.x ?? 0) > 0) m.k.add(o.uid);
      m.y += y;
      son30.set(n, m);
    }
  const gunler = [...son30.values()];

  return {
    seviyeDagilimi,
    /**
     * Tek çiçek tablosu: başlanmış çiçekler, en çok başlanan önce (ilk 30). `sorunlu`: en az 3 kişi
     * başlamış ve bitirme oranı %30'un altında.
     */
    cicekler: [...baslanan]
      .sort((a, b) => b.baslayan - a.baslayan || b.biten - a.biten)
      .slice(0, 30)
      .map((c) => ({ ...c, sorunlu: c.baslayan >= 3 && (c.oran ?? 0) < SORUNLU_ORAN })),
    sorunluSayisi: baslanan.filter((c) => c.baslayan >= 3 && (c.oran ?? 0) < SORUNLU_ORAN).length,
    baslananCicekSayisi: baslanan.length,
    toplamCicek: dizin.cicekler.length,
    birakanSayisi: birakan.length,
    birakma: [...birakma.values()].sort((a, b) => b.n - a.n).slice(0, 10),
    haftaIstat,
    xpDagilimi: xpKovalari.map(([etiket, a, b]) => ({ etiket, deger: say(liste, (o) => o.xp >= a && o.xp <= b) })),
    durmus: liste
      .filter((o) => o.yaprak > 0 && o.sonOgrenmeGun !== null && o.sonOgrenmeGun <= bugun - 14)
      .sort((a, b) => b.yaprak - a.yaprak),
    gunlukOgrenen: ort(
      gunler.reduce((t, g) => t + g.k.size, 0),
      gunler.length,
    ),
    gunlukYaprak: ort(
      gunler.reduce((t, g) => t + g.y, 0),
      gunler.length,
    ),
    istatGunSayisi: gunler.length,
  };
}

export type BeceriSatiri = BeceriToplam & {
  beceri: Beceri;
  kullanici: number;
  oran: ReturnType<typeof beceriOranlari>;
};

/** Beceri analizi: aralıktaki istatistik kaydından; isteğe bağlı seviye süzgeci (istatistikteki çalışılan seviye). */
export function beceriAnalizi(liste: KullaniciOzeti[], dizin: IcerikDizini, aralik: Aralik, seviye?: number) {
  const toplam = Object.fromEntries(BECERI_SIRASI.map((b) => [b, bosBeceriToplam()])) as Record<Beceri, BeceriToplam>;
  const kullanicilar = Object.fromEntries(BECERI_SIRASI.map((b) => [b, new Set<string>()])) as Record<
    Beceri,
    Set<string>
  >;
  const matris = dizin.seviyeler.map(() =>
    Object.fromEntries(BECERI_SIRASI.map((b) => [b, { ...bosBeceriToplam(), kullanici: new Set<string>() }])),
  ) as Record<Beceri, BeceriToplam & { kullanici: Set<string> }>[];
  const k = kova(aralik);
  const basl = kovalar(aralik, k);
  const trend = Object.fromEntries(BECERI_SIRASI.map((b) => [b, new Map(basl.map((x) => [x, 0]))])) as Record<
    Beceri,
    Map<number, number>
  >;

  for (const o of liste)
    for (const [g, v] of Object.entries(o.istat)) {
      const n = Number(g);
      if (n < aralik.bas || n > aralik.bit) continue;
      for (const [a, s] of Object.entries(v.b ?? {})) {
        const sv = Number(a[0]);
        const b = HARF_BECERI[a[1]!]!;
        const m = matris[sv]?.[b];
        if (m) {
          sayacEkle(m, s);
          if (s[0] + s[1] + s[2] > 0) m.kullanici.add(o.uid);
        }
        if (seviye !== undefined && sv !== seviye) continue;
        sayacEkle(toplam[b], s);
        if (s[0] + s[1] + s[2] > 0) kullanicilar[b].add(o.uid);
        const kb = kovaBasi(n, k);
        trend[b].set(kb, (trend[b].get(kb) ?? 0) + s[0] + s[2]);
      }
    }

  const satirlar: BeceriSatiri[] = BECERI_SIRASI.map((b) => ({
    beceri: b,
    ...toplam[b],
    kullanici: kullanicilar[b].size,
    oran: beceriOranlari(toplam[b]),
  }));

  // Uygulamada seçili beceri (kayıttaki `mode`): bu veri istatistik kaydından önce de vardı.
  const tercih = BECERI_SIRASI.map((b) => ({
    beceri: b,
    deger: say(liste, (o) => o.mod === b && (seviye === undefined || o.seviye === seviye)),
  }));

  return {
    satirlar,
    tercih,
    tercihYok: say(liste, (o) => !o.mod && (seviye === undefined || o.seviye === seviye)),
    matris: matris.map((sat, i) => ({
      seviye: i,
      ad: dizin.seviyeler[i]!.ad,
      cef: dizin.seviyeler[i]!.cef,
      hucreler: BECERI_SIRASI.map((b) => ({
        beceri: b,
        kullanici: sat[b].kullanici.size,
        yaprak: sat[b].dogru + sat[b].atlanan,
        oran: beceriOranlari(sat[b]),
      })),
    })),
    trend: basl.map((x) => ({
      gun: x,
      etiket: kovaEtiketi(x, k),
      degerler: Object.fromEntries(BECERI_SIRASI.map((b) => [b, trend[b].get(x) ?? 0])) as Record<Beceri, number>,
    })),
  };
}

export type Donem = "7" | "30" | "tum";

/** Başarı sıralamaları. Dönemlik olanlar istatistik kaydından gelir. */
export const SIRALAMA_OLCUTLERI = [
  { kod: "xp", ad: "Toplam XP" },
  { kod: "donemXp", ad: "Dönem XP" },
  { kod: "seri", ad: "Seri" },
  { kod: "yaprak", ad: "Yaprak" },
  { kod: "cicek", ad: "Çiçek" },
  { kod: "gun", ad: "Çalışılan gün" },
  ...BECERI_SIRASI.map((b) => ({ kod: b, ad: `${BECERI_ADI[b]} doğru` })),
] as const;
export type SiralamaOlcutu = (typeof SIRALAMA_OLCUTLERI)[number]["kod"];

export type SiralamaSatiri = {
  o: KullaniciOzeti;
  xp: number;
  donemXp: number;
  seri: number;
  yaprak: number;
  cicek: number;
  gun: number;
  beceri: Record<Beceri, { dogru: number; basari: number | null }>;
};

/**
 * Tek sıralama tablosu: her kişinin bütün ölçütleri bir satırda, seçilen ölçüte göre (eşitlikte XP)
 * ilk `n` kişi. Toplam XP, seri, yaprak ve çiçek tüm zamanlara; dönem XP, gün ve beceriler seçili döneme ait.
 */
export function siralamaTablosu(
  liste: KullaniciOzeti[],
  bugun: number,
  donem: Donem,
  olcut: SiralamaOlcutu,
  seviye?: number,
  n = 50,
): SiralamaSatiri[] {
  const L = seviye === undefined ? liste : liste.filter((o) => o.seviye === seviye);
  const bas = donem === "tum" ? 0 : bugun - Number(donem) + 1;
  const deger = (r: SiralamaSatiri) =>
    olcut in r.beceri ? r.beceri[olcut as Beceri].dogru : (r[olcut as Exclude<SiralamaOlcutu, Beceri>] as number);
  return L.map((o) => {
    const a = aralikIstat(o.istat, bas, bugun);
    return {
      o,
      xp: o.xp,
      donemXp: a.xp,
      seri: o.seri,
      yaprak: o.yaprak,
      cicek: o.cicek,
      gun: a.gun,
      beceri: Object.fromEntries(
        BECERI_SIRASI.map((b) => [b, { dogru: a.beceri[b].dogru, basari: beceriOranlari(a.beceri[b]).basari }]),
      ) as SiralamaSatiri["beceri"],
    };
  })
    .filter((r) => deger(r) > 0)
    .sort((p, q) => deger(q) - deger(p) || q.xp - p.xp)
    .slice(0, n);
}
