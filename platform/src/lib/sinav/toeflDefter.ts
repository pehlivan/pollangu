import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { ZORLUK_CIKIS, type DefterGirdisi, type ZorlukNedeni } from "./defter";
import { slugla } from "./ieltsDefter";
import { cumlelereBol, toeflSeviyesi, type ToeflParca, type ToeflVerisi } from "./toefl";
import { parcaAdimlari, TOEFL_SEVIYESI, type ToeflIlerlemesi } from "./toeflIlerleme";

/*
 * Petek Defteri'nin TOEFL girdileri: yalnız TOEFL verisinden (icerik/toefl/) üretilir; yeni içerik yazılmaz.
 * Ne toplandığı TOEFL ilerlemesinden hesaplanır, ayrıca kayıt yok:
 * - t-fNN: Flower'ın kalıp notu (notlar.json kuralı ve yapısı), Flower'a başlanınca. Parçanın
 *   `petek_defteri.kalip_notlari` listesi Flower kalıplarıyla aynıdır; ayrı girdi olmaz.
 * - t-w-<slug>: Parçanın `petek_defteri.kelimeler` listesi, Parça'nın Oku adımı bitince; örnek cümle okuma
 *   metninde kelimenin geçtiği ilk cümle.
 * Zorlandıklarım TOEFL ilerlemesinin `z` alanındadır (YDS ve IELTS'ten ayrı): Soru Turu yanlışı ve Oku'da
 * zorlanılan Flower `t-fNN` olarak zaten yazılıyor.
 */

/** TOEFL girdisi: defter girdisi + Parça no ("Parça N ›" düğmesi için). */
export type ToeflGirdisi = DefterGirdisi & { parca: number };

export const TOEFL_DEFTER_TURLERI: Record<string, string> = { kalip: "Kalıp", kelime: "Kelime" };

/** Flower kalıp notunun kimliği (Soru Turu yanlışları da bu kimlikle `z`'ye yazılır). */
export const toeflFlowerId = (no: number) => `t-f${String(no).padStart(2, "0")}`;

const kacis = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Okuma metninde kelimenin (kelime sınırıyla, büyük/küçük harf ayırmadan) geçtiği ilk cümle. */
function ornekCumle(parca: ToeflParca, kelime: string): string | undefined {
  const re = new RegExp(`\\b${kacis(kelime)}`, "i");
  return parca.oku.metin.flatMap(cumlelereBol).find((c) => re.test(c));
}

function parcaGirdileri(parca: ToeflParca, v: ToeflVerisi): ToeflGirdisi[] {
  const o: ToeflGirdisi[] = parca.flowers.map((f) => {
    const n = v.notlar.get(f.no);
    return {
      id: toeflFlowerId(f.no),
      tur: "kalip",
      en: f.kalip,
      tr: f.anlam,
      ...(n ? { aciklama: `${n.kural.replace(/\*/g, "")} Yapı: ${n.yapi}` } : {}),
      ornek: f.yapraklar[0]!.tam,
      ornek_tr: f.yapraklar[0]!.turkce,
      flower: f.no,
      kaynak: "flower",
      parca: parca.no,
    };
  });
  for (const w of parca.petek_defteri.kelimeler) {
    const en = w.trim();
    if (!en) continue;
    const ornek = ornekCumle(parca, en);
    o.push({
      id: `t-w-${slugla(en)}`,
      tur: "kelime",
      en,
      aciklama: `Parça ${parca.no} · ${parca.baslik}`,
      ...(ornek ? { ornek } : {}),
      flower: parca.flowers[0]!.no,
      kaynak: "yaprak",
      parca: parca.no,
    });
  }
  return o;
}

const onbellek = new WeakMap<ToeflVerisi, ToeflGirdisi[]>();

/** Bütün TOEFL girdileri (Parça sırasıyla); aynı kimlik ikinci kez gelirse ilki kalır. */
export function toeflGirdileri(v: ToeflVerisi): ToeflGirdisi[] {
  const h = onbellek.get(v);
  if (h) return h;
  const gorulen = new Set<string>();
  const o = v.parcalar.flatMap((p) => parcaGirdileri(p, v)).filter((g) => !gorulen.has(g.id) && !!gorulen.add(g.id));
  onbellek.set(v, o);
  return o;
}

/** TOEFL'a başlamış mı (ilerlemede iz var mı). */
export const toeflBasladiMi = (s: ToeflIlerlemesi | undefined): boolean =>
  !!s && !!(s.p || s.d || s.b || s.z || (s.g && Object.keys(s.g).length));

/** Toplanan TOEFL girdileri (Parça sırasıyla). */
export function toeflToplananlar(s: ToeflIlerlemesi, v: ToeflVerisi): ToeflGirdisi[] {
  const kaliplar = toeflSeviyesi(v).kaliplar;
  const baslandi = (no: number) => {
    const k = kaliplar[no - 1];
    return !!s.b?.[no] || (!!k && !!s.p?.[cicekAnahtari(TOEFL_SEVIYESI, k)]);
  };
  const okundu = new Set(v.parcalar.filter((p) => parcaAdimlari(s, p).oku).map((p) => p.no));
  return toeflGirdileri(v).filter((g) => (g.tur === "kalip" ? baslandi(g.flower) : okundu.has(g.parca)));
}

/** Zorlandıklarım (TOEFL): toplanan girdilerden listede olanlar. */
export function toeflZorlandiklarim(
  s: ToeflIlerlemesi,
  v: ToeflVerisi,
  toplanan = toeflToplananlar(s, v),
): { girdi: ToeflGirdisi; neden: ZorlukNedeni }[] {
  return toplanan.flatMap((g) => {
    const x = s.z?.[g.id];
    return x && x.d < ZORLUK_CIKIS ? [{ girdi: g, neden: x.k }] : [];
  });
}
