import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { ZORLUK_CIKIS, type DefterGirdisi, type ZorlukNedeni } from "./defter";
import { IELTS_SEVIYESI } from "./ielts";
import {
  akademikSeviyesi,
  gruptakiSorular,
  yaziliMi,
  type AkademikDosya,
  type AkademikGrup,
  type AkademikVerisi,
} from "./ieltsAcademic";
import { slugla } from "./ieltsDefter";
import type { IeltsTemel } from "./ieltsIlerleme";
import { cumlelereBol } from "./toefl";

/*
 * Petek Defteri'nin IELTS Academic girdileri: yalnız Academic verisinden (icerik/ielts/ielts-academic-*.json)
 * üretilir, yeni içerik yazılmaz. Ne toplandığı Academic ilerlemesinden (`sinav.ielts.academic`) hesaplanır:
 * - ia-fNN: Flower'ın kalıp notu (ielts-academic-notlar.json), Flower'a başlanınca.
 * - ia-w-<slug>: Dosya'nın `petek_defteri.kelimeler` kelimesi, Dosya'nın Oku adımı bitince; örnek cümle makaleden.
 * - ia-d-<dosya>-<sıra>: Dosya'nın `petek_defteri.dil` ifadesi (grafik / deneme dili), Oku bitince.
 * - ia-c-<dosya>-<o|l><sıra>: Oku/Dinle yazılı sorusunun doğru yazımı; yalnız yazım hatası ya da kelime sınırı
 *   yüzünden Zorlandıklarım'dayken.
 * - ia-g-<dosya>-<sıra>: Dosya Turu (Grafik / Paragraf Turu) maddesi; yalnız yanlıştan sonra Zorlandıklarım'dayken.
 * Zorlandıklarım Academic ilerlemesinin `z` alanındadır (GT'ninkinden ayrı); defterde GT ile aynı IELTS listesinde.
 */

/** Academic girdisi: defter girdisi + Dosya no ("Dosya N ›" düğmesi için). */
export type AkademikGirdisi = DefterGirdisi & { dosya: number };

/** Academic'e özgü türler (kalıp, kelime ve yazım GT'nin adlarını kullanır). */
export const AKADEMIK_DEFTER_TURLERI: Record<string, string> = {
  dil: "Akademik dil",
  tur: "Dosya Turu",
};

/** Kimliğin Academic'e ait olup olmadığı (Zorlandıklarım işlemleri doğru belgeye gitsin). */
export const akademikIdMi = (id: string) => id.startsWith("ia-");

export const akademikFlowerId = (no: number) => `ia-f${String(no).padStart(2, "0")}`;
/** Yazılı sorunun kimliği; `sira` 1'den başlar (Academic ekranlarıyla aynı). */
export const akademikCevapId = (dosya: number, alan: "o" | "l", sira: number) => `ia-c-${dosya}-${alan}${sira}`;
/** Dosya Turu maddesinin kimliği; `sira` 1'den başlar. */
export const akademikTurId = (dosya: number, sira: number) => `ia-g-${dosya}-${sira}`;

/** Makalede kelimenin geçtiği ilk cümle (büyük/küçük harf duyarsız, kelime sınırıyla). */
function ornekCumle(d: AkademikDosya, kelime: string): string | undefined {
  const kacis = kelime.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${kacis}`, "i");
  return d.oku.paragraflar.flatMap((p) => cumlelereBol(p.metin)).find((c) => re.test(c));
}

function dosyaGirdileri(d: AkademikDosya, v: AkademikVerisi): AkademikGirdisi[] {
  const ilk = d.flowers[0]!.no;
  const o: AkademikGirdisi[] = [];
  for (const f of d.flowers) {
    const n = v.notlar.get(f.no);
    o.push({
      id: akademikFlowerId(f.no),
      tur: "kalip",
      en: f.kalip,
      tr: n?.anlam ?? f.yapraklar[0]!.turkce,
      ...(n ? { aciklama: n.kural } : {}),
      ornek: f.yapraklar[0]!.tam,
      ornek_tr: f.yapraklar[0]!.turkce,
      flower: f.no,
      kaynak: "flower",
      dosya: d.no,
    });
  }
  for (const w of d.petek_defteri.kelimeler) {
    const en = w.trim();
    const ornek = ornekCumle(d, en);
    o.push({
      id: `ia-w-${slugla(en)}`,
      tur: "kelime",
      en,
      aciklama: `Academic Dosya ${d.no} · ${d.baslik}`,
      ...(ornek ? { ornek } : {}),
      flower: ilk,
      kaynak: "yaprak",
      dosya: d.no,
    });
  }
  d.petek_defteri.dil.forEach((x, i) =>
    o.push({
      id: `ia-d-${d.no}-${i + 1}`,
      tur: "dil",
      en: x,
      aciklama: `Academic Dosya ${d.no} · ${d.gorev.yaz.task === 1 ? "Task 1 grafik dili" : "Task 2 deneme dili"}`,
      flower: ilk,
      kaynak: "flower",
      dosya: d.no,
    }),
  );
  const yazili = (alan: "o" | "l", gruplar: AkademikGrup[]) =>
    gruptakiSorular(gruplar).forEach(({ g, q }, i) => {
      if (!yaziliMi(g.tip)) return;
      o.push({
        id: akademikCevapId(d.no, alan, i + 1),
        tur: "cevap",
        en: q.kabul?.[0] ?? q.dogru,
        aciklama: `${alan === "o" ? "Oku" : "Dinle"}, Academic Dosya ${d.no}: ${q.soru}`,
        flower: ilk,
        kaynak: "soru-turu",
        dosya: d.no,
      });
    });
  yazili("o", d.oku.soru_gruplari);
  yazili("l", d.dinle.soru_gruplari);
  d.dosya_turu.maddeler.forEach((m, i) =>
    o.push({
      id: akademikTurId(d.no, i + 1),
      tur: "tur",
      en: m.cumle,
      tr: m.cevap,
      aciklama: `${d.dosya_turu.ad}, Academic Dosya ${d.no}${m.aciklama ? `: ${m.aciklama}` : ""}`,
      flower: ilk,
      kaynak: "soru-turu",
      dosya: d.no,
    }),
  );
  return o;
}

const onbellek = new WeakMap<AkademikVerisi, AkademikGirdisi[]>();

/** Bütün Academic girdileri (Dosya sırasıyla); aynı kimlik ikinci kez gelirse ilki kalır. */
export function akademikGirdileri(v: AkademikVerisi): AkademikGirdisi[] {
  const h = onbellek.get(v);
  if (h) return h;
  const gorulen = new Set<string>();
  const o = v.dosyalar.flatMap((d) => dosyaGirdileri(d, v)).filter((g) => !gorulen.has(g.id) && !!gorulen.add(g.id));
  onbellek.set(v, o);
  return o;
}

/** Yalnız hatadan sonra gelen girdiler (yazım, Dosya Turu) defter boyuna sayılmaz. */
const hataGirdisiMi = (g: DefterGirdisi) => g.tur === "cevap" || g.tur === "tur";

/** Defterde sayılan (toplanabilir) Academic girdileri. */
export const akademikDefterBoyu = (v: AkademikVerisi) => akademikGirdileri(v).filter((g) => !hataGirdisiMi(g)).length;

/** Academic'e başlamış mı (ilerlemede iz var mı). */
export const akademikBasladiMi = (a: IeltsTemel | undefined): boolean =>
  !!a && !!(a.p || a.d || a.b || a.z || (a.g && Object.keys(a.g).length));

/** Toplanan Academic girdileri (Dosya sırasıyla). */
export function akademikToplananlar(a: IeltsTemel, v: AkademikVerisi): AkademikGirdisi[] {
  const kaliplar = akademikSeviyesi(v).kaliplar;
  const baslandi = (no: number) => {
    const k = kaliplar[no - 1];
    return !!a.b?.[no] || (!!k && !!a.p?.[cicekAnahtari(IELTS_SEVIYESI, k)]);
  };
  return akademikGirdileri(v).filter((g) =>
    g.tur === "kalip" ? baslandi(g.flower) : hataGirdisiMi(g) ? !!a.z?.[g.id] : !!a.g?.[g.dosya]?.o,
  );
}

/** Zorlandıklarım (Academic): toplanan girdilerden listede olanlar. */
export function akademikZorlandiklarim(
  a: IeltsTemel,
  v: AkademikVerisi,
  toplanan = akademikToplananlar(a, v),
): { girdi: AkademikGirdisi; neden: ZorlukNedeni }[] {
  return toplanan.flatMap((g) => {
    const x = a.z?.[g.id];
    return x && x.d < ZORLUK_CIKIS ? [{ girdi: g, neden: x.k }] : [];
  });
}
