import { z } from "zod";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import {
  okumadaZorlanan,
  SINAV_SEVIYESI,
  soruTuruSonucu,
  ydsAdimDurumu,
  zorlukSinirla,
  ZORLUK_CIKIS,
  type SinavIlerlemesi,
  type ZorlukKaydi,
  type ZorlukNedeni,
} from "./ilerleme";

export { ZORLUK_CIKIS, type ZorlukKaydi, type ZorlukNedeni };
import type { YdsVerisi } from "./yds";

/*
 * Petek Defteri: YDS'de öğrenilen kelime, phrasal verb, kalıp ve bağlaçlar. Kaynak:
 * icerik/yds/defter.json (büyümeye açık: girdiler id ile bulunur, sıraya ya da sayıya güvenilmez).
 * Bir girdinin deftere girmesi için ayrıca bir şey kaydedilmez; ilerlemeden (p, c) hesaplanır:
 * ana girdi (kaynak "flower") o Flower'ın Öğren adımı bitince, ek girdi (kaynak "soru-turu") o
 * Flower'ın Soru Turu bitince. "Zorlandıklarım" ise ilerlemenin `z` alanında durur.
 * Yaprak girdileri (kaynak "yaprak", icerik/yds/defter-yapraklar.json): Flower'ın yapraklarındaki
 * kelime ve öbekler; Öğren adımı bitince toplanır, Zorlandıklarım'a yalnız "Zorlandım" ile girer.
 */

const GirdiSema = z.object({
  /** Kalıcı kimlik: ana girdiler f001–f090, ek girdiler w-<slug>, yaprak girdileri y-<slug>. */
  id: z.string().trim().min(1),
  /** Tür anahtarı; tanınmayan tür "Diğer" altında gösterilir. */
  tur: z.string().trim().min(1),
  en: z.string().trim().min(1),
  /** Türkçe karşılık; dilbilgisi/kalıp girdilerinde olmayabilir (yerine açıklama gösterilir). */
  tr: z.string().trim().min(1).optional(),
  aciklama: z.string().trim().min(1).optional(),
  /** Sözcük türü (isim, fiil, sıfat…); yaprak girdilerinde. */
  sozcuk: z.string().trim().min(1).optional(),
  ornek: z.string().trim().min(1).optional(),
  ornek_tr: z.string().trim().min(1).optional(),
  flower: z.number().int().min(1),
  kaynak: z.enum(["flower", "soru-turu", "yaprak"]),
});

const DefterSema = z.object({
  surum: z.number().int().min(1),
  guncelleme: z.string(),
  turler: z.record(z.string(), z.string()).default({}),
  girdiler: z.array(z.unknown()),
});

export type DefterGirdisi = z.infer<typeof GirdiSema>;
export type Defter = { surum: number; turler: Record<string, string>; girdiler: DefterGirdisi[] };

/** Yaprak girdilerinin türü (defter.json'da yoksa). */
const EK_TURLER: Record<string, string> = { obek: "Kelime öbeği" };
const KAYNAK_SIRASI = { flower: 0, "soru-turu": 1, yaprak: 2 } as const;

/**
 * Ham defteri (ve yaprak girdilerini) süzer: bozuk girdi atlanır (uygulama çökmez), aynı id ikinci
 * kez gelirse ilki kalır. Girdiler Flower'a göre, Flower içinde ana girdi önce sıralanır.
 */
export function defterDogrula(ham: unknown, yapraklar?: unknown): Defter {
  const d = DefterSema.parse(ham);
  const ek = yapraklar === undefined ? null : DefterSema.parse(yapraklar);
  const gorulen = new Set<string>();
  const girdiler: DefterGirdisi[] = [];
  for (const g of [...d.girdiler, ...(ek?.girdiler ?? [])]) {
    const r = GirdiSema.safeParse(g);
    if (!r.success || gorulen.has(r.data.id)) continue;
    gorulen.add(r.data.id);
    girdiler.push(r.data);
  }
  girdiler.sort((a, b) => a.flower - b.flower || KAYNAK_SIRASI[a.kaynak] - KAYNAK_SIRASI[b.kaynak]);
  // defter.json'daki türler önce (çip sırası), yaprak türleri sona.
  const turler = { ...d.turler };
  for (const [k, ad] of Object.entries({ ...EK_TURLER, ...ek?.turler })) turler[k] ??= ad;
  return { surum: d.surum, turler, girdiler };
}

let yukleniyor: Promise<Defter> | null = null;

/** Defteri bir kez (tembel) yükler. */
export function defterYukle(): Promise<Defter> {
  yukleniyor ??= Promise.all([
    import("../../../icerik/yds/defter.json"),
    import("../../../icerik/yds/defter-yapraklar.json"),
  ]).then(
    ([d, y]) => defterDogrula(d.default, y.default),
    (e) => {
      yukleniyor = null;
      throw e;
    },
  );
  return yukleniyor;
}

/** Türün görünen adı; bilinmeyen tür "Diğer". */
export const turEtiketi = (d: Pick<Defter, "turler">, tur: string): string => d.turler[tur] ?? "Diğer";

/** YDS'ye başlamış mı (ilerlemede herhangi bir iz var mı). */
export const ydsBasladiMi = (s: SinavIlerlemesi | undefined): boolean => !!s && !!(s.p || s.d || s.b || s.c || s.z);

/** Flower'ın çiçek anahtarı (puan kaydında). */
const flowerAnahtari = (v: Pick<YdsVerisi, "flowerlar">, no: number): string | null => {
  const f = v.flowerlar.find((x) => x.no === no);
  return f ? cicekAnahtari(SINAV_SEVIYESI, f) : null;
};

/** Toplanan girdiler (defterdeki sırayla): Öğren'i biten Flower'ların ana girdileri, Soru Turu'nu biten Flower'ların ek girdileri. */
export function toplananlar(s: SinavIlerlemesi, v: YdsVerisi, d: Defter): DefterGirdisi[] {
  const ogrenBitti = new Map<number, boolean>();
  const turBitti = new Map<number, boolean>();
  const ogrenMi = (no: number) => {
    if (!ogrenBitti.has(no)) {
      const a = flowerAnahtari(v, no);
      const f = v.flowerlar.find((x) => x.no === no);
      ogrenBitti.set(no, !!a && !!f && ydsAdimDurumu(s.p, a, f.yapraklar.length).ogren);
    }
    return ogrenBitti.get(no)!;
  };
  const turMu = (no: number) => {
    if (!turBitti.has(no)) {
      const r = soruTuruSonucu(s, v, no);
      turBitti.set(no, r.toplam > 0 && r.cevaplanan >= r.toplam);
    }
    return turBitti.get(no)!;
  };
  return d.girdiler.filter((g) => (g.kaynak === "soru-turu" ? turMu(g.flower) : ogrenMi(g.flower)));
}

/* ---------- Zorlandıklarım ---------- */

export const NEDEN_METNI: Record<ZorlukNedeni, string> = {
  s: "Soru Turu'nda yanlış",
  o: "Oku'da 2. denemede",
  m: "Senin işaretin",
  y: "Neredeyse doğru: yazım hatası",
  k: "Kelime sınırını aştın",
};

/**
 * İlerlemeden çıkan otomatik zorluklar: Soru Turu'nda yanlış cevap verilen Flower'ın ana ve Soru Turu
 * girdileri ("s"), Oku'da ikinci denemede doğru yapılan Flower'ın ana girdisi ("o"). Yaprak girdileri
 * otomatik girmez (her yanlışta onlarca kelime dolmasın); yalnız "Zorlandım" ile.
 */
export function otomatikZorluklar(s: SinavIlerlemesi, v: YdsVerisi, d: Defter): Map<string, ZorlukNedeni> {
  const yanlis = new Set(v.sorular.filter((q) => s.c?.[q.id]?.[1] === "0").map((q) => q.flower));
  const o = new Map<string, ZorlukNedeni>();
  for (const g of d.girdiler) {
    if (g.kaynak === "yaprak") continue;
    if (yanlis.has(g.flower)) o.set(g.id, "s");
    else if (g.kaynak === "flower") {
      const f = v.flowerlar.find((x) => x.no === g.flower);
      if (f && okumadaZorlanan(s.p, cicekAnahtari(SINAV_SEVIYESI, f), f.yapraklar.length).length) o.set(g.id, "o");
    }
  }
  return o;
}

/**
 * Otomatik zorlukları ilk görüldükleri anda `z`'ye yazar. Kaydı olan girdiye dokunulmaz: listeden
 * çıkmış (d = 2) girdi aynı eski hatayla geri gelmez; yalnız yeni bir hata (`zorlukYeniHata`) ya da işaret getirir.
 */
export function zorlukDoldur(s: SinavIlerlemesi, v: YdsVerisi, d: Defter, gun: number): SinavIlerlemesi {
  const yeni: Record<string, ZorlukKaydi> = {};
  for (const [id, k] of otomatikZorluklar(s, v, d)) if (!s.z?.[id]) yeni[id] = { g: gun, d: 0, k };
  return Object.keys(yeni).length ? { ...s, z: zorlukSinirla({ ...s.z, ...yeni }) } : s;
}

/** Yeni bir hata ya da elle işaret: girdiler (yeniden) listeye girer. */
export function zorlukYeniHata<T extends Pick<SinavIlerlemesi, "z">>(
  s: T,
  ids: string[],
  k: ZorlukNedeni,
  gun: number,
): T {
  if (!ids.length) return s;
  return { ...s, z: zorlukSinirla({ ...s.z, ...Object.fromEntries(ids.map((id) => [id, { g: gun, d: 0, k }])) }) };
}

/** Tekrar kartında cevap: "Hatırladım" sayacı artırır, "Tekrar et" sıfırlar. */
export function zorlukCevap<T extends Pick<SinavIlerlemesi, "z">>(
  s: T,
  id: string,
  hatirladi: boolean,
  gun: number,
): T {
  const x = s.z?.[id];
  if (!x) return s;
  return { ...s, z: { ...s.z, [id]: { ...x, g: gun, d: hatirladi ? Math.min(x.d + 1, ZORLUK_CIKIS) : 0 } } };
}

/**
 * "Öğrendim": girdiyi elle listeden çıkarır (art arda 2 "Hatırladım" ile aynı sonuç). Henüz z'ye
 * yazılmamış otomatik zorluk da kaydedilir ki aynı eski hata onu geri getirmesin.
 */
export function zorlukCikar<T extends Pick<SinavIlerlemesi, "z">>(s: T, id: string, k: ZorlukNedeni, gun: number): T {
  const x = s.z?.[id];
  return { ...s, z: zorlukSinirla({ ...s.z, [id]: { g: gun, d: ZORLUK_CIKIS, k: x?.k ?? k } }) };
}

/** Listede mi (kaydı var ve henüz 2 kez art arda hatırlanmadı). */
export const zorlukta = (s: Pick<SinavIlerlemesi, "z">, id: string): boolean => {
  const x = s.z?.[id];
  return !!x && x.d < ZORLUK_CIKIS;
};

/**
 * Zorlandıklarım: toplanan girdilerden listede olanlar. `z`'ye henüz yazılmamış otomatik zorluklar
 * da sayılır (sayaçlar yazmadan önce de doğru olsun).
 */
export function zorlandiklarim(
  s: SinavIlerlemesi,
  v: YdsVerisi,
  d: Defter,
  toplanan = toplananlar(s, v, d),
): { girdi: DefterGirdisi; neden: ZorlukNedeni }[] {
  const oto = otomatikZorluklar(s, v, d);
  return toplanan.flatMap((g) => {
    const x = s.z?.[g.id];
    if (x) return x.d < ZORLUK_CIKIS ? [{ girdi: g, neden: x.k }] : [];
    const k = oto.get(g.id);
    return k ? [{ girdi: g, neden: k }] : [];
  });
}

/** Ana girdi (Flower'ın kalıbı) ve o Flower'ın Soru Turu girdileri (yaprak girdileri hariç). */
export const flowerGirdileri = (d: Defter, no: number): DefterGirdisi[] =>
  d.girdiler.filter((g) => g.flower === no && g.kaynak !== "yaprak");
export const anaGirdi = (d: Defter, no: number): DefterGirdisi | undefined =>
  d.girdiler.find((g) => g.flower === no && g.kaynak === "flower");

/** Arama: İngilizce ya da Türkçe (büyük/küçük harf ve Türkçe İ/ı duyarsız). */
export function defterAra(girdiler: DefterGirdisi[], sorgu: string): DefterGirdisi[] {
  const q = sorgu.trim().toLocaleLowerCase("tr");
  if (!q) return girdiler;
  const k = (t?: string) => (t ?? "").toLocaleLowerCase("tr");
  const e = (t?: string) => (t ?? "").toLowerCase();
  const qe = sorgu.trim().toLowerCase();
  return girdiler.filter(
    (g) => e(g.en).includes(qe) || k(g.tr).includes(q) || k(g.aciklama).includes(q) || e(g.ornek).includes(qe),
  );
}

/** Sayıya 3. tekil iyelik eki: 41'i, 40'ı, 6'sı, 3'ü, 0'ı ("Toplanan 138 girdiden 41'i"). */
export function sayiEki(n: number): string {
  const birler = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
  const onlar = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];
  const ek = n === 0 ? "ı" : n % 10 ? birler[n % 10]! : n % 100 ? onlar[(n % 100) / 10]! : n % 1000 ? "ü" : "i";
  return `${n}'${ek}`;
}

/* ---------- Petek hücresi olgunlaşması ---------- */

/** Hücre aşaması: Ham Bal → Olgunlaşan → Mühürlü. */
export type Olgunluk = "ham" | "olgun" | "muhur";
export const OLGUNLUK_SIRASI: readonly Olgunluk[] = ["ham", "olgun", "muhur"];
export const OLGUNLUK_ADI: Record<Olgunluk, string> = { ham: "Ham Bal", olgun: "Olgunlaşan", muhur: "Mühürlü" };
/** Bu kadar tekrarla Olgunlaşan, bu kadarla Mühürlü (0–1 Ham Bal, 2–4 Olgunlaşan, 5+ Mühürlü). */
export const OLGUN_ESIGI = 2;
export const MUHUR_ESIGI = 5;

/**
 * Girdinin tekrar sayısı: yeni alan yok, ilerlemeden hesaplanır. Girdinin Flower'ında geçilen her
 * adım bir tekrardır: Öğren, Oku, Yaz, Soru Turu'nun bitmesi ve Soru Turu'nun hepsinin doğru olması
 * (en fazla 5). Zorlandıklarım'dan çıkmış girdide art arda "Hatırladım" sayısı (en fazla 2) eklenir.
 */
export function tekrarSayisi(s: SinavIlerlemesi, v: YdsVerisi, g: Pick<DefterGirdisi, "id" | "flower">): number {
  const f = v.flowerlar.find((x) => x.no === g.flower);
  if (!f) return 0;
  const adim = ydsAdimDurumu(s.p, cicekAnahtari(SINAV_SEVIYESI, f), f.yapraklar.length);
  const tur = soruTuruSonucu(s, v, g.flower);
  const turBitti = tur.toplam > 0 && tur.cevaplanan >= tur.toplam;
  const z = s.z?.[g.id];
  return (
    Number(adim.ogren) +
    Number(adim.reading) +
    Number(adim.writing) +
    Number(turBitti) +
    Number(turBitti && tur.dogru === tur.toplam) +
    (z && z.d >= ZORLUK_CIKIS ? z.d : 0)
  );
}

/** Tekrar sayısından aşama. Zorlandıklarım'daki girdi (henüz oturmamış) her zaman Ham Bal'dır. */
export function olgunluk(tekrar: number, zorlukta: boolean): Olgunluk {
  if (zorlukta || tekrar < OLGUN_ESIGI) return "ham";
  return tekrar >= MUHUR_ESIGI ? "muhur" : "olgun";
}

/** Toplanan girdilerin aşamaları (id → aşama). `zor`: Zorlandıklarım'daki girdi kimlikleri. */
export function olgunluklar(
  s: SinavIlerlemesi,
  v: YdsVerisi,
  girdiler: DefterGirdisi[],
  zor: ReadonlySet<string>,
): Map<string, Olgunluk> {
  return new Map(girdiler.map((g) => [g.id, olgunluk(tekrarSayisi(s, v, g), zor.has(g.id))]));
}
