import type { PaketIskeleti } from "@/lib/icerik/sema";
import { grupBasligi, ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import { SEVIYE_ACMA_ORANI } from "@/lib/ogrenme/ilerleme";
import { sulamaGunu } from "@/lib/ogrenme/gunluk";
import { HARF_BECERI, istatCoz, type Istat, type Sayaclar } from "@/lib/uygulama/istat";
import type { Beceri } from "@/lib/uygulama/kayit";
import { BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { katla } from "./yonetimTipleri";
import { gunNoTz, gunTarihi } from "./zaman";

/**
 * Yönetici paneli için kullanıcı özeti. Yalnızca var olan veriden hesaplanır:
 * Firebase Auth (kayıt, son giriş, e-posta), Firestore `users/{uid}` (xp, done, streak, profil…)
 * ve beceri istatistiği `users/{uid}/istat/gunluk` (yalnızca kayıt başladıktan sonraki günler).
 * Şifre, belirteç gibi hiçbir güvenlik bilgisi buraya girmez.
 */

/** Sunucunun Firebase'den topladığı ham kullanıcı. */
export type HamKullanici = {
  uid: string;
  eposta: string | null;
  ad: string | null;
  dogrulandi: boolean;
  devreDisi: boolean;
  saglayicilar: string[];
  olusturma: number | null;
  sonGiris: number | null;
  sonYenileme: number | null;
  rol: string | null;
  belge: Record<string, unknown> | null;
  belgeGuncelleme: number | null;
  istat: unknown;
  etiketler: string[];
};

export type CicekBilgisi = { id: string; seviye: number; sira: number; ad: string; kalip: string; yaprak: number };

/** İçerikten bir kez çıkarılan dizin: anahtar → çiçek. */
export type IcerikDizini = {
  seviyeler: { ad: string; cef: string; yaprak: number; cicek: number }[];
  cicekler: CicekBilgisi[];
  anahtar: Map<string, number>;
  toplamYaprak: number;
};

export function icerikDizini(paket: PaketIskeleti): IcerikDizini {
  const cicekler: CicekBilgisi[] = [];
  const anahtar = new Map<string, number>();
  const seviyeler = paket.seviyeler.map((sv, si) => {
    let yaprak = 0;
    sv.kaliplar.forEach((k, ki) => {
      const i = cicekler.length;
      cicekler.push({
        id: `${si}:${ki}`,
        seviye: si,
        sira: ki,
        ad: grupBasligi(k.grup),
        kalip: k.kalip,
        yaprak: k.ogeler.length,
      });
      for (const o of k.ogeler) {
        anahtar.set(ilerlemeAnahtari(si, k, o), i);
        // Tohum'da eski sürüm anahtarı yalnızca tam cümleydi (ilerleme.ts ile aynı kural).
        if (si === 0 && !anahtar.has(tamCumle(k, o))) anahtar.set(tamCumle(k, o), i);
      }
      yaprak += k.ogeler.length;
    });
    return { ad: sv.ad, cef: sv.cef, yaprak, cicek: sv.kaliplar.length };
  });
  return { seviyeler, cicekler, anahtar, toplamYaprak: seviyeler.reduce((t, s) => t + s.yaprak, 0) };
}

export type BeceriToplam = {
  dogru: number;
  yanlis: number;
  atlanan: number;
  baslanan: number;
  biten: number;
  saniye: number;
};
export const bosBeceriToplam = (): BeceriToplam => ({
  dogru: 0,
  yanlis: 0,
  atlanan: 0,
  baslanan: 0,
  biten: 0,
  saniye: 0,
});
export function sayacEkle(t: BeceriToplam, s: Sayaclar) {
  t.dogru += s[0];
  t.yanlis += s[1];
  t.atlanan += s[2];
  t.baslanan += s[3];
  t.biten += s[4];
  t.saniye += s[5];
}

export type Durum = "aktif" | "pasif" | "kapali";

export type KullaniciOzeti = {
  uid: string;
  ad: string | null;
  eposta: string | null;
  dogrulandi: boolean;
  saglayicilar: string[];
  rol: string | null;
  kayit: number | null;
  kayitGun: number | null;
  sonGiris: number | null;
  sonGirisGun: number | null;
  sonOgrenmeGun: number | null;
  sonAktifGun: number | null;
  /** Firestore'da ilerleme belgesi var mı (yalnızca girişli kullanıcıların ilerlemesi buluta gelir). */
  bulut: boolean;
  belgeGuncelleme: number | null;
  /** Açık olan en yüksek seviye (0 = Tohum). */
  seviye: number;
  cef: string;
  seviyeAdi: string;
  xp: number;
  yaprak: number;
  cicek: number;
  /** Mevcut seviyedeki tamamlanma yüzdesi (0–100). */
  seviyeOrani: number;
  /** Tüm içerikteki tamamlanma yüzdesi (0–100). */
  genelOran: number;
  seviyeYaprak: number[];
  /** En ileri çiçek (en az bir yaprağı açık). */
  enIleri: { seviye: number; sira: number; ad: string } | null;
  /** Güncel seri: son çalışma bugün ya da dünse kayıtlı seri, değilse 0. */
  seri: number;
  seriSon: string | null;
  durum: Durum;
  mod: Beceri | null;
  placementLevel: number | null;
  etiketler: string[];
  /** Beceri toplamları (istatistik kaydı başladıktan sonra). */
  beceri: Record<Beceri, BeceriToplam>;
  /** Seviye × beceri toplamları ("0l" gibi anahtarlarla). */
  seviyeBeceri: Record<string, BeceriToplam>;
  istat: Istat;
  /** Yaprakların son sulandığı günlerin dağılımı (tekrar sulanan yaprak eski gününü kaybeder). */
  sulama: Record<string, number>;
  /** Bitmiş çiçeklerin ve başlanmış çiçeklerin dizin numaraları. */
  bitenCicekler: number[];
  baslananCicekler: number[];
  /** Başlanmış çiçeklerde açılan yaprak sayısı (dizin numarası → yaprak). */
  cicekYapraklari: Record<number, number>;
};

/** İstatistiklere girmeyenler: yönetici/editör rolleri ve "test" etiketli hesaplar. */
export const istatistikDisiMi = (k: { rol: string | null; etiketler: string[] }) =>
  k.rol === "admin" || k.rol === "editor" || k.etiketler.some((e) => katla(e) === "test");

/** İstatistik sayfalarında sayılan kullanıcılar (Kullanıcılar listesi herkesi gösterir). */
export const sayilanKullanicilar = <T extends { rol: string | null; etiketler: string[] }>(liste: T[]) =>
  liste.filter((k) => !istatistikDisiMi(k));

/** Bir kullanıcı son 30 günde bir şey yaptıysa aktif sayılır. */
export const AKTIF_GUN = 30;

const sayi = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function ozetCikar(h: HamKullanici, dizin: IcerikDizini, simdi: number): KullaniciOzeti {
  const bugun = gunNoTz(simdi);
  const b = h.belge ?? {};
  const done = (b.done && typeof b.done === "object" ? b.done : {}) as Record<string, unknown>;

  const cicekSay = new Map<number, Set<string>>();
  const sulama: Record<string, number> = {};
  let sonSulama: number | null = null;
  for (const [k, v] of Object.entries(done)) {
    const ci = dizin.anahtar.get(k);
    if (ci === undefined) continue;
    // Eski Tohum anahtarı ile yenisi aynı yaprağı gösterebilir: yaprağı tam cümleyle tekilleştir.
    const yaprakId = k.includes("|") ? k.split("|").slice(2).join("|") : k;
    (cicekSay.get(ci) ?? cicekSay.set(ci, new Set()).get(ci)!).add(yaprakId);
    const g = sulamaGunu(v as number);
    if (g !== null) {
      sulama[g] = (sulama[g] ?? 0) + 1;
      if (sonSulama === null || g > sonSulama) sonSulama = g;
    }
  }

  const seviyeYaprak = dizin.seviyeler.map(() => 0);
  const bitenCicekler: number[] = [];
  const baslananCicekler: number[] = [];
  let enIleriI = -1;
  const cicekYapraklari: Record<number, number> = {};
  for (const [ci, s] of cicekSay) {
    const c = dizin.cicekler[ci]!;
    const n = Math.min(s.size, c.yaprak);
    cicekYapraklari[ci] = n;
    seviyeYaprak[c.seviye]! += n;
    baslananCicekler.push(ci);
    if (n >= c.yaprak) bitenCicekler.push(ci);
    if (ci > enIleriI) enIleriI = ci;
  }
  bitenCicekler.sort((x, y) => x - y);
  baslananCicekler.sort((x, y) => x - y);
  const yaprak = seviyeYaprak.reduce((t, n) => t + n, 0);

  const pl = Number.isInteger(b.placementLevel) ? (b.placementLevel as number) : null;
  let seviye = 0;
  for (let i = 1; i < dizin.seviyeler.length; i++) {
    const acik =
      (pl !== null && i <= pl) || seviyeYaprak[i - 1]! >= Math.ceil(dizin.seviyeler[i - 1]!.yaprak * SEVIYE_ACMA_ORANI);
    if (acik) seviye = i;
  }
  const sv = dizin.seviyeler[seviye]!;

  const istat = istatCoz(h.istat);
  const beceri = Object.fromEntries(BECERI_SIRASI.map((x) => [x, bosBeceriToplam()])) as Record<Beceri, BeceriToplam>;
  const seviyeBeceri: Record<string, BeceriToplam> = {};
  let sonIstat: number | null = null;
  for (const [g, gun] of Object.entries(istat)) {
    let dolu = (gun.x ?? 0) > 0;
    for (const [a, s] of Object.entries(gun.b ?? {})) {
      sayacEkle(beceri[HARF_BECERI[a[1]!]!], s);
      sayacEkle((seviyeBeceri[a] ??= bosBeceriToplam()), s);
      if (s[0] + s[1] + s[2] > 0) dolu = true;
    }
    if (dolu && (sonIstat === null || Number(g) > sonIstat)) sonIstat = Number(g);
  }

  const sonOgrenmeGun = Math.max(sonSulama ?? -1, sonIstat ?? -1);
  const sonGirisMs = Math.max(h.sonGiris ?? 0, h.sonYenileme ?? 0) || null;
  const sonGirisGun = sonGirisMs ? gunNoTz(sonGirisMs) : null;
  const sonAktif = Math.max(sonOgrenmeGun, sonGirisGun ?? -1);

  const st = b.streak as { n?: unknown; last?: unknown } | undefined;
  const seriSon = typeof st?.last === "string" ? st.last : null;
  const seri = seriSon && seriSon >= gunTarihi(bugun - 1) ? Math.max(0, Math.round(sayi(st?.n))) : 0;

  const profil = b.profile as { u?: unknown } | undefined;
  const ad = (typeof profil?.u === "string" && profil.u.trim()) || h.ad || null;
  const xp = Math.max(0, Math.round(sayi(b.xp)));
  const mod =
    typeof b.mode === "string" && (BECERI_SIRASI as readonly string[]).includes(b.mode) ? (b.mode as Beceri) : null;
  const enIleri = enIleriI >= 0 ? dizin.cicekler[enIleriI]! : null;

  return {
    uid: h.uid,
    ad,
    eposta: h.eposta,
    dogrulandi: h.dogrulandi,
    saglayicilar: h.saglayicilar,
    rol: h.rol,
    kayit: h.olusturma,
    kayitGun: h.olusturma ? gunNoTz(h.olusturma) : null,
    sonGiris: sonGirisMs,
    sonGirisGun,
    sonOgrenmeGun: sonOgrenmeGun >= 0 ? sonOgrenmeGun : null,
    sonAktifGun: sonAktif >= 0 ? sonAktif : null,
    bulut: h.belge !== null,
    belgeGuncelleme: h.belgeGuncelleme,
    seviye,
    cef: sv.cef,
    seviyeAdi: sv.ad,
    xp,
    yaprak,
    cicek: bitenCicekler.length,
    seviyeOrani: sv.yaprak ? Math.round((seviyeYaprak[seviye]! / sv.yaprak) * 100) : 0,
    genelOran: dizin.toplamYaprak ? Math.round((yaprak / dizin.toplamYaprak) * 1000) / 10 : 0,
    seviyeYaprak,
    enIleri: enIleri ? { seviye: enIleri.seviye, sira: enIleri.sira, ad: enIleri.ad } : null,
    seri,
    seriSon,
    durum: h.devreDisi ? "kapali" : sonAktif >= bugun - AKTIF_GUN + 1 ? "aktif" : "pasif",
    mod,
    placementLevel: pl,
    etiketler: h.etiketler,
    beceri,
    seviyeBeceri,
    istat,
    sulama,
    bitenCicekler,
    baslananCicekler,
    cicekYapraklari,
  };
}

/** Beceri toplamından oranlar. Deneme yoksa `null` (gösterimde "veri yok"). */
export function beceriOranlari(t: BeceriToplam) {
  const deneme = t.dogru + t.yanlis;
  const yaprak = t.dogru + t.atlanan;
  return {
    /** Doğru cevap / tüm denemeler (yanlış denemeler dahil). */
    basari: deneme ? t.dogru / deneme : null,
    /** 2 yanlıştan sonra cevabı gösterilen ya da atlanan yaprak oranı. */
    atlama: yaprak ? t.atlanan / yaprak : null,
    /** Başlanıp bitirilmeyen çiçek oranı. */
    yarim: t.baslanan ? Math.max(0, 1 - t.biten / t.baslanan) : null,
    /** Yaprak başına ortalama saniye. */
    yaprakSn: yaprak ? t.saniye / yaprak : null,
  };
}

/** Kullanıcının en çok çalıştığı beceri (yaprak sayısına göre); hiç yoksa `null`. */
export function baskinBeceri(o: Pick<KullaniciOzeti, "beceri">): Beceri | null {
  let en: Beceri | null = null;
  let n = 0;
  for (const b of BECERI_SIRASI) {
    const m = o.beceri[b].dogru + o.beceri[b].atlanan;
    if (m > n) [en, n] = [b, m];
  }
  return en;
}

/** İstatistikte belirli bir gün aralığındaki XP ve beceri toplamı. */
export function aralikIstat(istat: Istat, bas: number, bit: number) {
  let xp = 0;
  const beceri = Object.fromEntries(BECERI_SIRASI.map((x) => [x, bosBeceriToplam()])) as Record<Beceri, BeceriToplam>;
  let gun = 0;
  for (const [g, v] of Object.entries(istat)) {
    const n = Number(g);
    if (n < bas || n > bit) continue;
    xp += v.x ?? 0;
    let dolu = (v.x ?? 0) > 0;
    for (const [a, s] of Object.entries(v.b ?? {})) {
      sayacEkle(beceri[HARF_BECERI[a[1]!]!], s);
      if (s[0] + s[1] + s[2] > 0) dolu = true;
    }
    if (dolu) gun++;
  }
  return { xp, beceri, gun };
}
