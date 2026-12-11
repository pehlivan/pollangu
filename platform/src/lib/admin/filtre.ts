import type { Beceri } from "@/lib/uygulama/kayit";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { baskinBeceri, beceriOranlari, type KullaniciOzeti } from "./ozet";
import { gunTarihi, tarihGun } from "./zaman";
import { katla } from "./yonetimTipleri";

/**
 * Kullanıcı listesi, segmentler ve kampanya hedefleri için ortak filtre.
 * Adres parametrelerinden okunur (paylaşılabilir/kaydedilebilir), saf ve testlidir.
 */
export type Filtre = {
  q?: string;
  seviye?: number;
  kayitBas?: number;
  kayitBit?: number;
  xpMin?: number;
  xpMax?: number;
  durum?: "aktif" | "pasif" | "kapali";
  /** Son N gün içinde aktif. */
  sonAktif?: number;
  /** En az N gündür aktif değil (hiç aktif olmamışlar dahil). */
  pasifGun?: number;
  seriMin?: number;
  oranMin?: number;
  oranMax?: number;
  cicekMin?: number;
  yaprakMax?: number;
  /** Bu beceride en az `beceriMin` yaprak çalışmış. */
  beceri?: Beceri;
  beceriMin?: number;
  /** En çok bu beceriyi çalışıyor. */
  yogun?: Beceri;
  /** En az iki beceride çalışmış. */
  cokBeceri?: boolean;
  /** `beceri` verilmişse o becerideki, verilmemişse herhangi bir becerideki başarı en az 10 denemede %60'ın altında. */
  dusuk?: boolean;
  etiket?: string;
};

export const FILTRE_ALANLARI = [
  "q",
  "seviye",
  "kayitBas",
  "kayitBit",
  "xpMin",
  "xpMax",
  "durum",
  "sonAktif",
  "pasifGun",
  "seriMin",
  "oranMin",
  "oranMax",
  "cicekMin",
  "yaprakMax",
  "beceri",
  "beceriMin",
  "yogun",
  "cokBeceri",
  "dusuk",
  "etiket",
] as const;

export type Parametreler = Record<string, string | string[] | undefined>;

const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const tamsayi = (v: string | undefined, enAz: number, enCok: number) => {
  if (v === undefined || !/^-?\d+$/.test(v)) return undefined;
  const n = Number(v);
  return n >= enAz && n <= enCok ? n : undefined;
};
const beceriMi = (v: string | undefined): Beceri | undefined =>
  (BECERI_SIRASI as readonly string[]).includes(v ?? "") ? (v as Beceri) : undefined;

/** Hazır kullanıcı grupları: her biri bir filtre (tarihler bugüne göre). */
export const HAZIR_GRUPLAR: { kod: string; ad: string; aciklama: string; filtre: (bugun: number) => Filtre }[] = [
  { kod: "yeni", ad: "Yeni kayıt olanlar", aciklama: "Son 7 günde kayıt oldu", filtre: (b) => ({ kayitBas: b - 6 }) },
  { kod: "duzenli", ad: "Düzenli çalışanlar", aciklama: "En az 3 günlük seri", filtre: () => ({ seriMin: 3 }) },
  { kod: "pasif3", ad: "3 gündür gelmeyenler", aciklama: "Son 3 gündür aktif değil", filtre: () => ({ pasifGun: 3 }) },
  { kod: "pasif7", ad: "7 gündür gelmeyenler", aciklama: "Son 7 gündür aktif değil", filtre: () => ({ pasifGun: 7 }) },
  {
    kod: "pasif30",
    ad: "30 gündür gelmeyenler",
    aciklama: "Son 30 gündür aktif değil",
    filtre: () => ({ pasifGun: 30 }),
  },
  { kod: "basarili", ad: "Başarılı öğrenciler", aciklama: "En az 10 çiçek bitirdi", filtre: () => ({ cicekMin: 10 }) },
  {
    kod: "seviye-sonu",
    ad: "Sonraki seviyeye yakın",
    aciklama: "Mevcut seviyenin %55–69'u bitti (%70'te sonraki seviye açılır)",
    filtre: () => ({ oranMin: 55, oranMax: 69 }),
  },
  {
    kod: "dusuk-etkilesim",
    ad: "Düşük etkileşimli",
    aciklama: "3 günden eski hesap, 8'den az yaprak",
    filtre: (b) => ({ kayitBit: b - 3, yaprakMax: 7 }),
  },
  ...BECERI_SIRASI.map((x) => ({
    kod: `yogun-${x}`,
    ad: `${BECERI_ADI[x]} odaklı`,
    aciklama: `En çok ${BECERI_ADI[x].toLowerCase()} çalışıyor`,
    filtre: () => ({ yogun: x }),
  })),
  {
    kod: "gelisim",
    ad: "Bir beceride zorlananlar",
    aciklama: "Bir becerideki başarı en az 10 denemede %60'ın altında",
    filtre: () => ({ dusuk: true }),
  },
];

export function filtreCoz(p: Parametreler, bugun: number): Filtre {
  const grup = HAZIR_GRUPLAR.find((g) => g.kod === tek(p.grup));
  const f: Filtre = grup ? grup.filtre(bugun) : {};
  const q = tek(p.q);
  if (q) f.q = q.slice(0, 80);
  const set = <K extends keyof Filtre>(k: K, v: Filtre[K] | undefined) => {
    if (v !== undefined) f[k] = v;
  };
  set("seviye", tamsayi(tek(p.seviye), 0, 4));
  set("kayitBas", tarihGun(tek(p.kayitBas)) ?? undefined);
  set("kayitBit", tarihGun(tek(p.kayitBit)) ?? undefined);
  set("xpMin", tamsayi(tek(p.xpMin), 0, 1e7));
  set("xpMax", tamsayi(tek(p.xpMax), 0, 1e7));
  const d = tek(p.durum);
  if (d === "aktif" || d === "pasif" || d === "kapali") f.durum = d;
  set("sonAktif", tamsayi(tek(p.sonAktif), 1, 3650));
  set("pasifGun", tamsayi(tek(p.pasifGun), 1, 3650));
  set("seriMin", tamsayi(tek(p.seriMin), 0, 100000));
  set("oranMin", tamsayi(tek(p.oranMin), 0, 100));
  set("oranMax", tamsayi(tek(p.oranMax), 0, 100));
  set("cicekMin", tamsayi(tek(p.cicekMin), 0, 10000));
  set("yaprakMax", tamsayi(tek(p.yaprakMax), 0, 100000));
  set("beceri", beceriMi(tek(p.beceri)));
  set("beceriMin", tamsayi(tek(p.beceriMin), 1, 100000));
  set("yogun", beceriMi(tek(p.yogun)));
  if (tek(p.cokBeceri) === "1") f.cokBeceri = true;
  if (tek(p.dusuk) === "1") f.dusuk = true;
  const e = tek(p.etiket);
  if (e) f.etiket = e.slice(0, 40);
  return f;
}

/** Filtreyi adres parametrelerine geri çevirir (segment kaydı ve bağlantılar için). */
export function filtreParametreleri(f: Filtre): Record<string, string> {
  const o: Record<string, string> = {};
  for (const k of FILTRE_ALANLARI) {
    const v = f[k];
    if (v === undefined || v === false) continue;
    if (k === "kayitBas" || k === "kayitBit") o[k] = gunTarihi(v as number);
    else o[k] = v === true ? "1" : String(v);
  }
  return o;
}

const DUSUK_BASARI = 0.6;
const DUSUK_EN_AZ_DENEME = 10;

function becerideDusuk(o: KullaniciOzeti, b: Beceri) {
  const t = o.beceri[b];
  const oran = beceriOranlari(t).basari;
  return t.dogru + t.yanlis >= DUSUK_EN_AZ_DENEME && oran !== null && oran < DUSUK_BASARI;
}

const becerideYaprak = (o: KullaniciOzeti, b: Beceri) => o.beceri[b].dogru + o.beceri[b].atlanan;

export function filtreyeUyar(o: KullaniciOzeti, f: Filtre, bugun: number): boolean {
  if (f.q) {
    const q = katla(f.q);
    const metin = katla(`${o.ad ?? ""} ${o.eposta ?? ""} ${o.uid}`);
    if (!metin.includes(q)) return false;
  }
  if (f.seviye !== undefined && o.seviye !== f.seviye) return false;
  if (f.kayitBas !== undefined && (o.kayitGun === null || o.kayitGun < f.kayitBas)) return false;
  if (f.kayitBit !== undefined && (o.kayitGun === null || o.kayitGun > f.kayitBit)) return false;
  if (f.xpMin !== undefined && o.xp < f.xpMin) return false;
  if (f.xpMax !== undefined && o.xp > f.xpMax) return false;
  if (f.durum && o.durum !== f.durum) return false;
  if (f.sonAktif !== undefined && (o.sonAktifGun === null || o.sonAktifGun < bugun - f.sonAktif + 1)) return false;
  if (f.pasifGun !== undefined && o.sonAktifGun !== null && o.sonAktifGun > bugun - f.pasifGun) return false;
  if (f.seriMin !== undefined && o.seri < f.seriMin) return false;
  if (f.oranMin !== undefined && o.seviyeOrani < f.oranMin) return false;
  if (f.oranMax !== undefined && o.seviyeOrani > f.oranMax) return false;
  if (f.cicekMin !== undefined && o.cicek < f.cicekMin) return false;
  if (f.yaprakMax !== undefined && o.yaprak > f.yaprakMax) return false;
  // "dusuk" ile birlikte verilen beceri yalnızca hangi becerinin düşük olduğunu seçer.
  if (f.beceri && !f.dusuk && becerideYaprak(o, f.beceri) < (f.beceriMin ?? 1)) return false;
  if (f.yogun && baskinBeceri(o) !== f.yogun) return false;
  if (f.cokBeceri && BECERI_SIRASI.filter((b) => becerideYaprak(o, b) > 0).length < 2) return false;
  if (f.dusuk && !(f.beceri ? becerideDusuk(o, f.beceri) : BECERI_SIRASI.some((b) => becerideDusuk(o, b))))
    return false;
  if (f.etiket && !o.etiketler.some((e) => katla(e) === katla(f.etiket!))) return false;
  return true;
}

export const filtrele = (liste: KullaniciOzeti[], f: Filtre, bugun: number) =>
  liste.filter((o) => filtreyeUyar(o, f, bugun));

/** Filtrenin okunur özeti (etiket çipleri için). */
export function filtreAciklamasi(f: Filtre, seviyeAdlari: string[]): string[] {
  const o: string[] = [];
  if (f.q) o.push(`Arama: "${f.q}"`);
  if (f.seviye !== undefined) o.push(`Seviye: ${seviyeAdlari[f.seviye] ?? f.seviye}`);
  if (f.kayitBas !== undefined) o.push(`Kayıt ≥ ${gunTarihi(f.kayitBas)}`);
  if (f.kayitBit !== undefined) o.push(`Kayıt ≤ ${gunTarihi(f.kayitBit)}`);
  if (f.xpMin !== undefined) o.push(`XP ≥ ${f.xpMin}`);
  if (f.xpMax !== undefined) o.push(`XP ≤ ${f.xpMax}`);
  if (f.durum) o.push(`Durum: ${DURUM_ADI[f.durum]}`);
  if (f.sonAktif !== undefined) o.push(`Son ${f.sonAktif} günde aktif`);
  if (f.pasifGun !== undefined) o.push(`${f.pasifGun}+ gündür gelmiyor`);
  if (f.seriMin !== undefined) o.push(`Seri ≥ ${f.seriMin}`);
  if (f.oranMin !== undefined) o.push(`Seviye ilerlemesi ≥ %${f.oranMin}`);
  if (f.oranMax !== undefined) o.push(`Seviye ilerlemesi ≤ %${f.oranMax}`);
  if (f.cicekMin !== undefined) o.push(`Çiçek ≥ ${f.cicekMin}`);
  if (f.yaprakMax !== undefined) o.push(`Yaprak ≤ ${f.yaprakMax}`);
  if (f.beceri) o.push(`${BECERI_ADI[f.beceri]}${f.dusuk ? "" : ` ≥ ${f.beceriMin ?? 1} yaprak`}`);
  if (f.yogun) o.push(`En çok: ${BECERI_ADI[f.yogun]}`);
  if (f.cokBeceri) o.push("2+ beceri");
  if (f.dusuk) o.push(f.beceri ? `${BECERI_ADI[f.beceri]} başarısı < %60` : "Bir beceride başarı < %60");
  if (f.etiket) o.push(`Etiket: ${f.etiket}`);
  return o;
}

export const DURUM_ADI = { aktif: "Aktif", pasif: "Pasif", kapali: "Kapalı" } as const;

export const SIRALAMA_ALANLARI = {
  ad: (o: KullaniciOzeti) => (o.ad ?? o.eposta ?? "").toLocaleLowerCase("tr"),
  eposta: (o: KullaniciOzeti) => o.eposta ?? "",
  kayit: (o: KullaniciOzeti) => o.kayit ?? 0,
  sonAktif: (o: KullaniciOzeti) => o.sonAktifGun ?? -1,
  seviye: (o: KullaniciOzeti) => o.seviye * 1000 + o.seviyeOrani,
  xp: (o: KullaniciOzeti) => o.xp,
  cicek: (o: KullaniciOzeti) => o.cicek,
  yaprak: (o: KullaniciOzeti) => o.yaprak,
  seri: (o: KullaniciOzeti) => o.seri,
  oran: (o: KullaniciOzeti) => o.seviyeOrani,
} as const;
export type SiralamaAlani = keyof typeof SIRALAMA_ALANLARI;

export function sirala(liste: KullaniciOzeti[], alan: string | undefined, yon: string | undefined) {
  const a = (alan && alan in SIRALAMA_ALANLARI ? alan : "kayit") as SiralamaAlani;
  const f = SIRALAMA_ALANLARI[a];
  const carpan = yon === "artan" ? 1 : -1;
  return [...liste].sort((x, y) => {
    const p = f(x);
    const q = f(y);
    const c = typeof p === "string" ? p.localeCompare(q as string, "tr") : p - (q as number);
    return c * carpan || x.uid.localeCompare(y.uid);
  });
}

export const SAYFA_BOYUTU = 25;

export function sayfala<T>(liste: T[], sayfa: number, boyut = SAYFA_BOYUTU) {
  const sayfaSayisi = Math.max(1, Math.ceil(liste.length / boyut));
  const s = Math.min(Math.max(1, Math.floor(sayfa) || 1), sayfaSayisi);
  return { sayfa: s, sayfaSayisi, ogeler: liste.slice((s - 1) * boyut, s * boyut), toplam: liste.length };
}
