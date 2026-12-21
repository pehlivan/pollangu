import type { SinavIlerlemesi } from "./ilerleme";
import { SIKLAR, type Sik, type YdsNotu, type YdsSoru, type YdsVerisi } from "./yds";

/*
 * Çeldirici Avı (Kovan › YDS): Soru Turu sorularından 5 soruluk kısa tur. Amaç tuzak şıkkı tanımak:
 * yanlış şık seçilince o şıkkın neden çeldirici olduğu tek cümleyle söylenir. Yeni puan, XP, seri ya da
 * lig yoktur; Soru Turu cevaplarına (Hasat) da yazılmaz. Takılınan Flower'ın girdileri Petek Defteri'ne
 * (Zorlandıklarım) düşer, Soru Turu'ndaki gibi.
 *
 * Şıklara özel açıklama içerikte yok. Açıklama önce "Kalıbın kuralı" notunda (sinavda / dikkat) o şıkkın
 * adıyla geçen cümleden alınır; bulunmazsa soru türüne göre genel bir cümle ve sorunun kendi açıklaması
 * gösterilir (`kaynak: "genel"`). Yeni metin uydurulmaz.
 */

export const AV_SORU_SAYISI = 5;

export type CeldiriciAciklamasi = { metin: string; kaynak: "not" | "genel" };

const sade = (t: string) =>
  t
    .toLocaleLowerCase("en")
    .replace(/[…]|\.\.\./g, " ")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Not metnini cümlelere böler (`*` içindeki noktalar bölmez). */
function cumleler(metin: string): string[] {
  const sonuc: string[] = [];
  let bas = 0;
  let italik = false;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i]!;
    if (c === "*") italik = !italik;
    else if (!italik && (c === "." || c === ";") && (i + 1 === metin.length || metin[i + 1] === " ")) {
      sonuc.push(metin.slice(bas, i + 1).trim());
      bas = i + 1;
    }
  }
  const kalan = metin.slice(bas).trim();
  if (kalan) sonuc.push(kalan);
  return sonuc.filter(Boolean);
}

/** Cümledeki `*…*` içinde adı geçen ifadeler: "*because, despite*" → ["because", "despite"]. */
function italikler(cumle: string): string[] {
  return cumle
    .split("*")
    .filter((_, i) => i % 2 === 1)
    .flatMap((p) => [p, ...p.split(/\s*[,/]\s*|\s+(?:ya da|veya|or)\s+/)])
    .map(sade)
    .filter(Boolean);
}

/** Şık, notta italik olarak (ör. *in spite of*) geçen bir cümle var mı? */
export function nottakiCumle(sik: string, not: Pick<YdsNotu, "sinavda" | "dikkat"> | undefined): string | null {
  if (!not) return null;
  const aranan = sade(sik);
  if (!aranan) return null;
  for (const metin of [...not.dikkat, not.sinavda])
    for (const c of cumleler(metin)) if (italikler(c).includes(aranan)) return c;
  return null;
}

const GENEL: Record<string, string> = {
  "Boşluk doldurma": "Bu şık boşluğa anlamca ya da yapıca uymuyor.",
  "Diyalog tamamlama": "Bu cevap konuşmanın akışına uymuyor.",
};

/** Seçilen yanlış şıkkın neden çeldirici olduğu; doğru şıkta `null`. */
export function celdiriciAciklama(soru: YdsSoru, sik: Sik, not?: YdsNotu): CeldiriciAciklamasi | null {
  if (sik === soru.dogru) return null;
  const cumle = nottakiCumle(soru.siklar[sik], not);
  if (cumle) return { metin: cumle, kaynak: "not" };
  return { metin: GENEL[soru.tip] ?? "Bu şık cümlenin anlamını tam karşılamıyor.", kaynak: "genel" };
}

/** Bütün çeldiricilerde nottan açıklama bulunabilen sayısı (içerik planı için). */
export function celdiriciKapsami(v: Pick<YdsVerisi, "sorular">, notlar: Map<number, YdsNotu>) {
  let toplam = 0;
  let nottan = 0;
  for (const q of v.sorular)
    for (const h of SIKLAR) {
      if (h === q.dogru) continue;
      toplam++;
      if (nottakiCumle(q.siklar[h], notlar.get(q.flower))) nottan++;
    }
  return { toplam, nottan, eksik: toplam - nottan };
}

function karistir<T>(dizi: T[], rnd: () => number): T[] {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Turun soruları: önce Soru Turu'nda yanlış yapılanlar, sonra çalışılan Flower'ların öbür soruları;
 * yetmezse baştaki Flower'lardan. Aynı soru iki kez gelmez.
 */
export function avSorulari(
  v: Pick<YdsVerisi, "sorular">,
  s: SinavIlerlemesi,
  rnd: () => number = Math.random,
  n = AV_SORU_SAYISI,
): YdsSoru[] {
  const cevap = s.c ?? {};
  const calisilan = new Set<number>(Object.keys(s.b ?? {}).map(Number));
  for (const q of v.sorular) if (cevap[q.id]) calisilan.add(q.flower);
  const yanlis = v.sorular.filter((q) => cevap[q.id]?.endsWith("0"));
  const tanidik = v.sorular.filter((q) => calisilan.has(q.flower) && !cevap[q.id]?.endsWith("0"));
  const bastan = [...v.sorular].sort((a, b) => a.flower - b.flower || a.id - b.id);
  const secilen: YdsSoru[] = [];
  const gorulen = new Set<number>();
  for (const havuz of [karistir(yanlis, rnd), karistir(tanidik, rnd), bastan])
    for (const q of havuz) {
      if (secilen.length >= n) return secilen;
      if (gorulen.has(q.id)) continue;
      gorulen.add(q.id);
      secilen.push(q);
    }
  return secilen;
}
