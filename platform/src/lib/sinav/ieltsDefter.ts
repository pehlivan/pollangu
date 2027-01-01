import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { ZORLUK_CIKIS, type DefterGirdisi, type ZorlukNedeni } from "./defter";
import { ieltsSeviyesi, IELTS_SEVIYESI, type IeltsSahne, type IeltsVerisi } from "./ielts";
import type { IeltsIlerlemesi } from "./ieltsIlerleme";

/*
 * Petek Defteri'nin IELTS girdileri: YDS defterinden ayrı, yalnız IELTS verisinden (icerik/ielts/) üretilir;
 * yeni içerik yazılmaz. Ne toplandığı IELTS ilerlemesinden hesaplanır, ayrıca kayıt yok:
 * - i-fNN: Flower'ın kalıp notu (notlar.json), Flower'a başlanınca.
 * - i-w-<slug>: Sahne'nin "… kelimeleri:" notundaki kelimeler, Sahne'nin Oku adımı bitince.
 * - i-n-<sahne>-<sıra>: Sahne'nin öbür Petek notları (kalıp notları, mektup tonu kartı…), Oku bitince.
 * - i-c-<sahne>-<o|l|t><sıra>: Oku/Dinle tamamlama sorusu ya da Sahne Turu maddesinin doğru yazımı; yalnız
 *   "neredeyse doğru" (yazım) ya da kelime sınırını aşan cevaptan sonra, Zorlandıklarım'dayken.
 * Zorlandıklarım IELTS ilerlemesinin `z` alanındadır (YDS ve TOEFL'dan ayrı).
 */

/** IELTS girdisi: defter girdisi + Sahne no ("Sahne N ›" düğmesi için). */
export type IeltsGirdisi = DefterGirdisi & { sahne: number };

export const IELTS_DEFTER_TURLERI: Record<string, string> = {
  kalip: "Kalıp",
  kelime: "Kelime",
  not: "Not",
  cevap: "Yazım",
};

/** Kalıcı kimlik parçası: küçük harf, harf/rakam dışı tire ("furnished / unfurnished" → "furnished-unfurnished"). */
export const slugla = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Flower kalıp notunun kimliği (Soru Turu yanlışları da bu kimlikle `z`'ye yazılır). */
export const ieltsFlowerId = (no: number) => `i-f${String(no).padStart(2, "0")}`;
/** Tamamlama sorusu / Sahne Turu maddesi kimliği: alan "o" Oku, "l" Dinle, "t" Sahne Turu. */
export const ieltsCevapId = (sahne: number, alan: "o" | "l" | "t", i: number) => `i-c-${sahne}-${alan}${i}`;

/** "Ev kelimeleri: studio, furnished / unfurnished, …" gibi bir not mu? (etiket, içerik) */
function notuAyir(not: string): { etiket: string; icerik: string } {
  const i = not.indexOf(":");
  return i > 0 ? { etiket: not.slice(0, i).trim(), icerik: not.slice(i + 1).trim() } : { etiket: "", icerik: not };
}
const kelimeNotuMu = (etiket: string) => /kelimeleri$/i.test(etiket);

function sahneGirdileri(sahne: IeltsSahne, v: IeltsVerisi): IeltsGirdisi[] {
  const ilk = sahne.flowers[0]!.no;
  const o: IeltsGirdisi[] = [];
  for (const f of sahne.flowers) {
    const n = v.notlar.get(f.no);
    o.push({
      id: ieltsFlowerId(f.no),
      tur: "kalip",
      en: f.kalip,
      tr: f.anlam,
      ...(n ? { aciklama: n.kural } : {}),
      ornek: f.yapraklar[0]!.tam,
      ornek_tr: f.yapraklar[0]!.turkce,
      flower: f.no,
      kaynak: "flower",
      sahne: sahne.no,
    });
  }
  sahne.petek_defteri.notlar.forEach((not, k) => {
    const { etiket, icerik } = notuAyir(not);
    if (kelimeNotuMu(etiket)) {
      for (const w of icerik.split(/,\s*/)) {
        const en = w.trim();
        if (!en) continue;
        o.push({
          id: `i-w-${slugla(en)}`,
          tur: "kelime",
          en,
          aciklama: `Sahne ${sahne.no} · ${sahne.baslik} (${etiket.toLocaleLowerCase("tr")})`,
          flower: ilk,
          kaynak: "yaprak",
          sahne: sahne.no,
        });
      }
    } else
      o.push({
        id: `i-n-${sahne.no}-${k + 1}`,
        tur: "not",
        en: etiket || `Sahne ${sahne.no} notu`,
        aciklama: icerik,
        flower: ilk,
        kaynak: "flower",
        sahne: sahne.no,
      });
  });
  const cevap = (alan: "o" | "l", i: number, soru: string, dogru: string) =>
    o.push({
      id: ieltsCevapId(sahne.no, alan, i),
      tur: "cevap",
      en: dogru,
      aciklama: `${alan === "o" ? "Oku" : "Dinle"}, Sahne ${sahne.no}: ${soru}`,
      flower: ilk,
      kaynak: "soru-turu",
      sahne: sahne.no,
    });
  sahne.oku.sorular.forEach((q, i) => q.tip === "tamamlama" && cevap("o", i, q.soru, q.kabul[0] ?? q.dogru));
  sahne.dinle.sorular.forEach((q, i) => q.tip === "tamamlama" && cevap("l", i, q.soru, q.kabul[0] ?? q.dogru));
  sahne.sahne_turu.maddeler.forEach((m, i) =>
    o.push({
      id: ieltsCevapId(sahne.no, "t", i),
      tur: "cevap",
      en: m.cevap,
      aciklama: `Sahne Turu, Sahne ${sahne.no}: söyleneni yaz`,
      flower: ilk,
      kaynak: "soru-turu",
      sahne: sahne.no,
    }),
  );
  return o;
}

const onbellek = new WeakMap<IeltsVerisi, IeltsGirdisi[]>();

/** Bütün IELTS girdileri (Sahne sırasıyla); aynı kimlik ikinci kez gelirse ilki kalır (ör. iki Sahne'de aynı kelime). */
export function ieltsGirdileri(v: IeltsVerisi): IeltsGirdisi[] {
  const h = onbellek.get(v);
  if (h) return h;
  const gorulen = new Set<string>();
  const o = v.sahneler.flatMap((s) => sahneGirdileri(s, v)).filter((g) => !gorulen.has(g.id) && !!gorulen.add(g.id));
  onbellek.set(v, o);
  return o;
}

/** Defterde sayılan (toplanabilir) girdiler: yazım girdileri yalnız hata olunca geldiği için sayılmaz. */
export const ieltsDefterBoyu = (v: IeltsVerisi) => ieltsGirdileri(v).filter((g) => g.tur !== "cevap").length;

/** IELTS'e başlamış mı (ilerlemede iz var mı; ilk giriş ekranı sayılmaz). */
export const ieltsBasladiMi = (s: IeltsIlerlemesi | undefined): boolean =>
  !!s && !!(s.p || s.d || s.b || s.z || (s.g && Object.keys(s.g).length));

/** Toplanan IELTS girdileri (Sahne sırasıyla). */
export function ieltsToplananlar(s: IeltsIlerlemesi, v: IeltsVerisi): IeltsGirdisi[] {
  const kaliplar = ieltsSeviyesi(v).kaliplar;
  const baslandi = (no: number) => {
    const k = kaliplar[no - 1];
    return !!s.b?.[no] || (!!k && !!s.p?.[cicekAnahtari(IELTS_SEVIYESI, k)]);
  };
  return ieltsGirdileri(v).filter((g) =>
    g.tur === "kalip" ? baslandi(g.flower) : g.tur === "cevap" ? !!s.z?.[g.id] : !!s.g?.[g.sahne]?.o,
  );
}

/** Zorlandıklarım (IELTS): toplanan girdilerden listede olanlar. */
export function ieltsZorlandiklarim(
  s: IeltsIlerlemesi,
  v: IeltsVerisi,
  toplanan = ieltsToplananlar(s, v),
): { girdi: IeltsGirdisi; neden: ZorlukNedeni }[] {
  return toplanan.flatMap((g) => {
    const x = s.z?.[g.id];
    return x && x.d < ZORLUK_CIKIS ? [{ girdi: g, neden: x.k }] : [];
  });
}
