import type { DersPaketi } from "@/lib/icerik/sema";
import { grupBasligi, tamCumle } from "@/lib/icerik/yardimci";

/**
 * Kalıp sayfaları (pollangu.com/ingilizce/kaliplar/i-am): her kalıba statik, dizine eklenebilir bir sayfa.
 * Metinlerin hepsi paketten gelir; burada yalnız gruplama, adres (slug) ve başlık şablonu durur.
 *
 * Adresler kalıcıdır: `icerik/kalip-adresleri-tr-<dil>.json` dosyasında saklanır (`npm run kalip:adres`).
 * Kaynakta bir kalıp değişince eski adresi `yonlendirmeler`'e düşer ve yeni adresi elle yazılana dek test geçmez.
 */

/** Kalıp adres dosyası: kalıp anahtarı → slug; kaldırılan eski slug → yeni slug (kalıcı yönlendirme). */
export type KalipAdresDosyasi = { adresler: Record<string, string>; yonlendirmeler: Record<string, string> };

/** Sayfa kimliği: kalıbın kendisi (boşluklar sadeleşir; büyük/küçük harf korunur, Almanca "Sie"≠"sie"). */
export const kalipAnahtari = (kalip: string): string => kalip.trim().replace(/\s+/g, " ");

/** Rusça vurgu işareti (´) ve Arapça harekeler atılır: aramada kimse yazmaz (başlık ve açıklama için). */
export const aramaBicimi = (s: string): string => s.replace(/\u0301/g, "").replace(/[\u064B-\u065F\u0670]/g, "");

const KIRIL: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
}; // prettier-ignore

const LATIN_OZEL: [RegExp, string][] = [
  [/ä/g, "ae"],
  [/ö/g, "oe"],
  [/ü/g, "ue"],
  [/ß/g, "ss"],
  [/œ/g, "oe"],
  [/æ/g, "ae"],
];

/** Adres parçası: küçük harf, aksansız, Kiril harfler Latin'e çevrilir; en fazla `enFazla` harf, kelime sınırında kesilir. */
export function slugla(metin: string, enFazla = 60): string {
  let s = metin.replace(/\u0301/g, "").toLowerCase();
  for (const [r, y] of LATIN_OZEL) s = s.replace(r, y);
  s = [...s].map((c) => KIRIL[c] ?? c).join("");
  s = s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length > enFazla) {
    const kes = s.slice(0, enFazla + 1);
    const i = kes.lastIndexOf("-");
    s = i > 0 ? kes.slice(0, i) : s.slice(0, enFazla);
  }
  return s;
}

export const SLUG_BICIMI = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type KalipCumlesi = { cumle: string; ceviri: string; okunus?: string };

/** Kalıbın bir çiçeği (aynı kalıp birden çok çiçekte geçebilir: İspanyolca "¿Qué" A1 ve A2). */
export type KalipCicegi = {
  seviye: number;
  seviyeAd: string;
  cef: string;
  /** Çiçeğin seviyedeki sırası (0'dan). */
  sira: number;
  /** Bölüm (grup başlığı): "Kendini tanıt". */
  bolum: string;
  cumleler: KalipCumlesi[];
};

export type KalipSayfasi = {
  anahtar: string;
  slug: string;
  kalip: string;
  kalipOkunus?: string;
  cicekler: KalipCicegi[];
};

type KalipGrubu = Omit<KalipSayfasi, "slug">;

/** Paketteki kalıplar, ilk geçtikleri sırayla; aynı kalıbın çiçekleri tek grupta. */
function kalipGruplari(paket: DersPaketi): KalipGrubu[] {
  const gruplar = new Map<string, KalipGrubu>();
  paket.seviyeler.forEach((sv, si) =>
    sv.kaliplar.forEach((k, ki) => {
      const anahtar = kalipAnahtari(k.kalip);
      let g = gruplar.get(anahtar);
      if (!g) {
        g = { anahtar, kalip: anahtar, kalipOkunus: k.kalipOkunus, cicekler: [] };
        gruplar.set(anahtar, g);
      }
      g.kalipOkunus ??= k.kalipOkunus;
      g.cicekler.push({
        seviye: si,
        seviyeAd: sv.ad,
        cef: sv.cef,
        sira: ki,
        bolum: grupBasligi(k.grup),
        cumleler: k.ogeler.map((o) => ({ cumle: tamCumle(k, o), ceviri: o.ceviri, okunus: o.okunus })),
      });
    }),
  );
  return [...gruplar.values()];
}

/** Yeni bir kalıbın önerilen slug'ı. Arapça yalnız kalıp okunuşundan; okunuş yoksa "filiz-02". */
function yeniSlug(paket: DersPaketi, g: KalipGrubu): string {
  const ilk = g.cicekler[0]!;
  const kaynak = paket.hedefDil === "ar" ? (g.kalipOkunus ?? "") : g.kalip;
  return slugla(kaynak) || `${slugla(ilk.seviyeAd)}-${String(ilk.sira + 1).padStart(2, "0")}`;
}

/** Çakışmada eklenen ek: İspanyolca "¿Hay" → "hay-soru", "¡Qué" → "que-unlem"; öbürleri seviye ("-a2"). */
function ayirici(g: KalipGrubu): string {
  if (/^[¿?]/.test(g.kalip) || /[?؟]$/.test(g.kalip)) return "soru";
  if (/^[¡]/.test(g.kalip)) return "unlem";
  return g.cicekler[0]!.cef.toLowerCase();
}

/**
 * Adres dosyasını paketle eşitler: var olan slug'lar korunur, yeni kalıplara slug verilir
 * (çakışırsa "-soru"/"-unlem"/"-a2", sonra "-2" …). Paketten kalkan kalıbın slug'ı `yonlendirmeler`'e boş hedefle düşer.
 */
export function adresleriGuncelle(
  paket: DersPaketi,
  eski: KalipAdresDosyasi = { adresler: {}, yonlendirmeler: {} },
): { dosya: KalipAdresDosyasi; kaldirilan: string[] } {
  const gruplar = kalipGruplari(paket);
  const simdiki = new Set(gruplar.map((g) => g.anahtar));
  const kullanilan = new Set<string>(Object.keys(eski.yonlendirmeler));
  for (const g of gruplar) if (eski.adresler[g.anahtar]) kullanilan.add(eski.adresler[g.anahtar]!);

  const adresler: Record<string, string> = {};
  for (const g of gruplar) {
    let slug = eski.adresler[g.anahtar];
    if (!slug) {
      const taban = yeniSlug(paket, g);
      slug = taban;
      if (kullanilan.has(slug)) slug = `${taban}-${ayirici(g)}`;
      for (let n = 2; kullanilan.has(slug); n++) slug = `${taban}-${n}`;
      kullanilan.add(slug);
    }
    adresler[g.anahtar] = slug;
  }

  const yonlendirmeler = { ...eski.yonlendirmeler };
  const kaldirilan: string[] = [];
  for (const [anahtar, slug] of Object.entries(eski.adresler)) {
    if (simdiki.has(anahtar)) continue;
    kaldirilan.push(anahtar);
    yonlendirmeler[slug] ??= "";
  }
  return { dosya: { adresler, yonlendirmeler }, kaldirilan };
}

/** Adres dosyasındaki sorunlar (boş liste = sağlam). */
export function adresSorunlari(paket: DersPaketi, dosya: KalipAdresDosyasi): string[] {
  const sorunlar: string[] = [];
  const gruplar = kalipGruplari(paket);
  const anahtarlar = new Set(gruplar.map((g) => g.anahtar));
  const sluglar = new Map<string, string>();
  for (const g of gruplar) if (!dosya.adresler[g.anahtar]) sorunlar.push(`Adresi yok: ${g.anahtar}`);
  for (const [anahtar, slug] of Object.entries(dosya.adresler)) {
    if (!anahtarlar.has(anahtar)) sorunlar.push(`Pakette yok: ${anahtar}`);
    if (!SLUG_BICIMI.test(slug)) sorunlar.push(`Geçersiz slug: ${slug}`);
    if (sluglar.has(slug)) sorunlar.push(`Aynı slug iki kalıpta: ${slug}`);
    sluglar.set(slug, anahtar);
  }
  for (const [eskiSlug, hedef] of Object.entries(dosya.yonlendirmeler)) {
    if (sluglar.has(eskiSlug)) sorunlar.push(`Yönlendirilen slug hâlâ kullanımda: ${eskiSlug}`);
    if (!sluglar.has(hedef)) sorunlar.push(`Yönlendirme hedefi yok: ${eskiSlug} → "${hedef}"`);
  }
  return sorunlar;
}

/** Paketin kalıp sayfaları, içerikteki sırayla. Adresi olmayan kalıp varsa hata (derleme durur). */
export function kalipSayfalari(paket: DersPaketi, dosya: KalipAdresDosyasi): KalipSayfasi[] {
  return kalipGruplari(paket).map((g) => {
    const slug = dosya.adresler[g.anahtar];
    if (!slug) throw new Error(`${paket.hedefDil}: "${g.anahtar}" kalıbının adresi yok (npm run kalip:adres)`);
    return { ...g, slug };
  });
}

/** Kalıp listesi sayfası: seviye → bölüm → çiçekler (her çiçek kendi kalıp sayfasına bağlanır). */
export type KalipListesi = {
  ad: string;
  cef: string;
  bolumler: { ad: string; kaliplar: { slug: string; kalip: string }[] }[];
}[];

/** /<dil>/kaliplar başlığı ve meta açıklaması (açıklama 150–160 karakter hedefi). */
export function kalipListesiMetni(ad: string, sayi: number) {
  return {
    baslik: `${ad} kalıpları: örnek cümleler ve Türkçesi`,
    aciklama: `${sayi.toLocaleString("tr-TR")} ${ad} kalıbı, A1'den C1'e seviye seviye: her kalıp sekiz örnek cümle ve Türkçe çevirisiyle. Kalıbı seç, örnek cümleleri incele, ücretsiz alıştır.`,
  };
}

export function kalipListesi(paket: DersPaketi, sayfalar: KalipSayfasi[]): KalipListesi {
  const slugu = new Map(sayfalar.map((s) => [s.anahtar, s.slug]));
  return paket.seviyeler.map((sv) => {
    const bolumler: KalipListesi[number]["bolumler"] = [];
    for (const k of sv.kaliplar) {
      const ad = grupBasligi(k.grup);
      if (bolumler.at(-1)?.ad !== ad) bolumler.push({ ad, kaliplar: [] });
      const anahtar = kalipAnahtari(k.kalip);
      bolumler.at(-1)!.kaliplar.push({ slug: slugu.get(anahtar)!, kalip: anahtar });
    }
    return { ad: sv.ad, cef: sv.cef, bolumler };
  });
}

export type KalipKomsulari = {
  /** Aynı seviye ve bölümdeki öbür kalıplar. */
  bolum: { slug: string; kalip: string }[];
  onceki?: { slug: string; kalip: string };
  sonraki?: { slug: string; kalip: string };
};

/** Komşu kalıplar: kalıbın ilk çiçeğinin bölümü ve içerikteki önceki/sonraki çiçek. */
export function kalipKomsulari(paket: DersPaketi, sayfalar: KalipSayfasi[], slug: string): KalipKomsulari {
  const sayfa = sayfalar.find((s) => s.slug === slug);
  if (!sayfa) return { bolum: [] };
  const ilk = sayfa.cicekler[0]!;
  const slugu = new Map(sayfalar.map((s) => [s.anahtar, s.slug]));
  const sira = paket.seviyeler.flatMap((sv, si) =>
    sv.kaliplar.map((k, ki) => {
      const kalip = kalipAnahtari(k.kalip);
      return { si, ki, bolum: grupBasligi(k.grup), kalip, slug: slugu.get(kalip)! };
    }),
  );
  const i = sira.findIndex((x) => x.si === ilk.seviye && x.ki === ilk.sira);
  const bul = (yon: 1 | -1) => {
    for (let j = i + yon; j >= 0 && j < sira.length; j += yon) if (sira[j]!.slug !== slug) return sira[j]!;
    return undefined;
  };
  const sade = (x?: { slug: string; kalip: string }) => (x ? { slug: x.slug, kalip: x.kalip } : undefined);
  const bolum = sira.filter((x) => x.si === ilk.seviye && x.bolum === ilk.bolum && x.slug !== slug);
  return {
    bolum: [...new Map(bolum.map((x) => [x.slug, sade(x)!])).values()],
    onceki: sade(bul(-1)),
    sonraki: sade(bul(1)),
  };
}

/** Uzun kalıp başlıkta kısalır: "If I had known about the …". */
export function kisalt(s: string, enFazla = 45): string {
  if (s.length <= enFazla) return s;
  const kes = s.slice(0, enFazla);
  const i = kes.lastIndexOf(" ");
  return `${(i > 20 ? kes.slice(0, i) : kes).replace(/[\s,;:]+$/, "")} …`;
}

/** Bu sayıdan az farklı cümlesi olan kalıp sayfası dizine eklenmez (ince içerik). */
export const DIZIN_ESIGI = 6;

export type KalipSayfasiMetni = {
  /** Sekme başlığı (şablon " · Pollangu" ekler). */
  baslik: string;
  aciklama: string;
  /** "Tohum (A1)" ya da "Tohum (A1) ve Filiz (A2)". */
  seviyeler: string;
  cumleSayisi: number;
  dizinle: boolean;
};

/** Kalıp sayfasının başlık ve açıklaması; cümleler ve sayılar paketten. */
export function kalipSayfasiMetni(dil: { ad: string }, s: KalipSayfasi, aciklamaSiniri = 160): KalipSayfasiMetni {
  const kisa = kisalt(aramaBicimi(s.kalip));
  const seviyeListesi = [...new Map(s.cicekler.map((c) => [c.seviye, `${c.seviyeAd} (${c.cef})`])).values()];
  const cefler = [...new Set(s.cicekler.map((c) => c.cef))].join(", ");
  const seviyeler =
    seviyeListesi.length < 2
      ? seviyeListesi.join("")
      : `${seviyeListesi.slice(0, -1).join(", ")} ve ${seviyeListesi.at(-1)}`;
  const cumleler = s.cicekler.flatMap((c) => c.cumleler);
  const farkli = new Set(cumleler.map((c) => c.cumle)).size;

  const bas = `“${kisa}” kalıbıyla ${cumleler.length} ${dil.ad} örnek cümle`;
  const son = `. ${seviyeler} ${seviyeListesi.length > 1 ? "seviyeleri" : "seviyesi"}, ücretsiz alıştırma.`;
  const ornekler: string[] = [];
  for (const c of cumleler) {
    const parca = `${aramaBicimi(c.cumle)} (${c.ceviri})`;
    const aday = [...ornekler, parca].join(", ");
    if (`${bas}: ${aday}${son}`.length > aciklamaSiniri) break;
    ornekler.push(parca);
  }
  return {
    baslik: `${dil.ad} “${kisa}” kalıbı: örnek cümleler ve Türkçesi (${cefler})`,
    aciklama: ornekler.length ? `${bas}: ${ornekler.join(", ")}${son}` : `${bas}${son}`,
    seviyeler,
    cumleSayisi: cumleler.length,
    dizinle: farkli >= DIZIN_ESIGI,
  };
}
