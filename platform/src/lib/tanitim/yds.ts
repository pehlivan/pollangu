import defterHam from "../../../icerik/yds/defter.json";
import defterYapraklarHam from "../../../icerik/yds/defter-yapraklar.json";
import flowersHam from "../../../icerik/yds/flowers.json";
import notlarHam from "../../../icerik/yds/notlar.json";
import soruHam from "../../../icerik/yds/soru-turu.json";
import adreslerHam from "../../../icerik/kalip-adresleri-yds.json";
import type { DersPaketi } from "@/lib/icerik/sema";
import { defterDogrula, type DefterGirdisi } from "@/lib/sinav/defter";
import {
  turAdi,
  ydsDogrula,
  ydsNotlariDogrula,
  ydsSeviyesi,
  type YdsFlower,
  type YdsNotu,
  type YdsSoru,
} from "@/lib/sinav/yds";
import { kalipAnahtari, kisalt, type KalipAdresDosyasi } from "./kaliplar";

/*
 * Tanıtımdaki YDS sayfaları (/yds, /yds/kaliplar/<slug>): metinlerin hepsi icerik/yds/ dosyalarından.
 * Sorular Pollangu'nun hazırladığı YDS tarzı sorulardır; açık sayfada kalıp başına bir örnek gösterilir.
 * Adresler kalıcıdır: icerik/kalip-adresleri-yds.json (`npm run kalip:adres`).
 */

const VERI = ydsDogrula(flowersHam, soruHam);
const NOTLAR = ydsNotlariDogrula(notlarHam);
const DEFTER = defterDogrula(defterHam, defterYapraklarHam);

/** YDS kalıpları, kalıp adres altyapısının beklediği paket biçiminde (adres üretimi için). */
export const YDS_PAKETI: DersPaketi = { surum: 1, kaynakDil: "tr", hedefDil: "en", seviyeler: [ydsSeviyesi(VERI)] };

export const YDS_ADRESLERI: KalipAdresDosyasi = adreslerHam;

export type YdsCumlesi = { cumle: string; ceviri: string; alternatif?: string; karsi?: string };

export type YdsSayfasi = {
  no: number;
  slug: string;
  kalip: string;
  konu: string;
  /** "Kelime (1-6)" */
  tur: string;
  cumleler: YdsCumlesi[];
  not?: YdsNotu;
  /** Açık sayfadaki tek örnek soru (boşluk doldurma). */
  soru?: YdsSoru;
  /** Petek Defteri girdileri (kalıbın kendisi, yaprak kelimeleri, soru turu kelimeleri). */
  kelimeler: DefterGirdisi[];
};

function sayfa(f: YdsFlower): YdsSayfasi {
  const slug = YDS_ADRESLERI.adresler[kalipAnahtari(f.kalip)];
  if (!slug) throw new Error(`YDS: "${f.kalip}" kalıbının adresi yok (npm run kalip:adres)`);
  const sorular = VERI.sorular.filter((s) => s.flower === f.no);
  return {
    no: f.no,
    slug,
    kalip: kalipAnahtari(f.kalip),
    konu: f.konu,
    tur: f.yds_soru_turu,
    cumleler: f.yapraklar.map((y) => ({
      cumle: y.tam,
      ceviri: y.turkce,
      ...(y.alternatif ? { alternatif: y.alternatif } : {}),
      ...(y.karsi_taraf ? { karsi: y.karsi_taraf } : {}),
    })),
    not: NOTLAR.get(f.no),
    soru: sorular.find((s) => s.tip === "Boşluk doldurma") ?? sorular[0],
    kelimeler: DEFTER.girdiler.filter((g) => g.flower === f.no),
  };
}

/** YDS kalıp sayfaları, Flower sırasıyla. */
export const YDS_SAYFALARI: YdsSayfasi[] = VERI.flowerlar.map(sayfa);

/** Sayılar içerikten (elle yazılmaz). */
export const YDS_OZETI = {
  kalip: VERI.flowerlar.length,
  cumle: VERI.flowerlar.reduce((t, f) => t + f.yapraklar.length, 0),
  soru: VERI.sorular.length,
  kelime: DEFTER.girdiler.length,
  tur: new Set(VERI.flowerlar.map((f) => f.yds_soru_turu)).size,
  konu: new Set(VERI.flowerlar.map((f) => f.konu)).size,
};

/** "Kelime (1-6)" → "1–6" (soru numaraları); yoksa boş. */
export const soruNumaralari = (tur: string): string => /\(([^)]*)\)\s*$/.exec(tur)?.[1]?.replace("-", "–") ?? "";

/** Soru türlerine göre kalıplar (içerikteki sırayla). `kimlik`: sayfa içi bağlantı (#kelime). */
export function ydsTurGruplari(sayfalar = YDS_SAYFALARI) {
  const gruplar: { tur: string; ad: string; numaralar: string; kimlik: string; sayfalar: YdsSayfasi[] }[] = [];
  for (const s of sayfalar) {
    let g = gruplar.find((x) => x.tur === s.tur);
    if (!g) {
      const ad = turAdi(s.tur);
      g = { tur: s.tur, ad, numaralar: soruNumaralari(s.tur), kimlik: ydsKimlik(ad), sayfalar: [] };
      gruplar.push(g);
    }
    g.sayfalar.push(s);
  }
  return gruplar;
}

/** "Cümle tamamlama" → "cumle-tamamlama" (Türkçe harfler sadeleşir). */
export function ydsKimlik(ad: string): string {
  return ad
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Notlardaki `*…*` işaretleri düz metinde atılır. */
export const yildizsiz = (s: string): string => s.replace(/\*/g, "");

/** Komşular: aynı konudaki öbür kalıplar ve Flower sırasında önceki/sonraki. */
export function ydsKomsulari(no: number, sayfalar = YDS_SAYFALARI) {
  const i = sayfalar.findIndex((s) => s.no === no);
  const s = sayfalar[i];
  return {
    konu: s ? sayfalar.filter((x) => x.konu === s.konu && x.no !== no) : [],
    onceki: i > 0 ? sayfalar[i - 1] : undefined,
    sonraki: i >= 0 && i < sayfalar.length - 1 ? sayfalar[i + 1] : undefined,
  };
}

/** Kalıp sayfasının başlık ve açıklaması: kural notu ve cümleler içerikten. */
export function ydsSayfasiMetni(s: YdsSayfasi, aciklamaSiniri = 160): { baslik: string; aciklama: string } {
  const kisa = kisalt(s.kalip);
  const numara = soruNumaralari(s.tur);
  const son = ` ${s.cumleler.length} örnek cümle ve YDS tarzı soru.`;
  let bas = s.not ? yildizsiz(s.not.kural) : `${s.konu}: “${kisa}” kalıbı.`;
  if (`${bas}${son}`.length > aciklamaSiniri) {
    const kes = bas.slice(0, aciklamaSiniri - son.length - 2);
    bas = `${kes.slice(0, Math.max(kes.lastIndexOf(" "), 20)).replace(/[\s,;:]+$/, "")} …`;
  }
  return {
    baslik: `YDS “${kisa}” kalıbı: ${s.konu}${numara ? ` (${turAdi(s.tur)} ${numara})` : ""}`,
    aciklama: `${bas}${son}`,
  };
}
