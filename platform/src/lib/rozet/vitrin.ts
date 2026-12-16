/**
 * Profildeki "Rozetler" vitrini: kazanılanlar renkli, kazanılmayanlar kilitli; kademeli rozette en
 * yüksek kademe + sonrakine ilerleme, tekrarlananlarda ×sayı, sayılabilen şartlarda ilerleme çubuğu.
 */
import { deger, ROZET_AYARI, ROZETLER, type Rozet, type RozetVerisi } from "./rozet";
import type { RozetKaydi } from "./rozetKaydi";

/** Henüz verisi tutulmayan ölçütler: bu rozetler vitrinde gösterilmez (lig sıraları). */
const SAKLI_OLCUTLER = new Set(["weekRankFinal", "weekRankGain"]);

export type VitrinOgesi = {
  rozet: Rozet;
  /** Görsel kimliği (kademede `id@n`). */
  gorsel: string;
  /** Başlık: kademede kademe adı, değilse rozet adı. */
  baslik: string;
  /** Son kazanma tarihi (YYYY-AA-GG); kazanılmadıysa yok. */
  tarih?: string;
  /** Kaç kez kazanıldı (haftalık/yıllık tekrarlar). */
  sayi: number;
  /** Kademeli rozette kazanılan en yüksek kademe (0: hiç). */
  kademe: number;
  /** Sonraki hedefe ilerleme (şart sayılabiliyorsa ve hedef henüz tutmadıysa). */
  ilerleme?: { simdi: number; hedef: number };
};

export type VitrinGrubu = { ad: string; ogeler: VitrinOgesi[] };

/** Rozet vitrinde görünür mü: lig rozetleri ve tarihi belirlenmemiş doğum günü gizli; ay rozetleri yalnız o ay (ya da kazanıldıysa). */
function gorunur(b: Rozet, ay: number, kazanildi: boolean): boolean {
  if (SAKLI_OLCUTLER.has(b.rule.metric)) return false;
  if (b.rule.window?.config && !ROZET_AYARI[b.rule.window.config]) return false;
  if (b.month && b.month !== ay && !kazanildi) return false;
  return true;
}

/** Vitrin sırası: genel rozetler önce, sonra haftalık, ayın rozetleri ve özel günler. */
const TUR_SIRASI: Record<Rozet["type"], number> = { genel: 0, haftalik: 1, aylik: 2, ozelgun: 3 };

export function rozetVitrini(kayit: RozetKaydi | undefined, v: RozetVerisi): VitrinGrubu[] {
  const k = kayit?.k ?? {};
  const anahtarlar = Object.keys(k);
  const ay = Number(v.today.slice(5, 7));
  const gruplar = new Map<string, VitrinOgesi[]>();
  for (const b of [...ROZETLER].sort((a, c) => TUR_SIRASI[a.type] - TUR_SIRASI[c.type])) {
    const x = deger(b.rule, v) ?? 0;
    let oge: VitrinOgesi;
    if (b.stages) {
      let kademe = 0;
      b.stages.forEach((_, i) => k[`${b.id}@${i + 1}`] && (kademe = i + 1));
      const sonraki = b.stages[kademe];
      oge = {
        rozet: b,
        gorsel: `${b.id}@${Math.max(kademe, 1)}`,
        baslik: kademe ? b.stages[kademe - 1]!.title : b.name,
        tarih: kademe ? k[`${b.id}@${kademe}`] : undefined,
        sayi: kademe ? 1 : 0,
        kademe,
        ilerleme: sonraki ? { simdi: Math.min(x, sonraki.value), hedef: sonraki.value } : undefined,
      };
    } else {
      const benim = anahtarlar.filter((a) => a === b.id || (a.startsWith(`${b.id}-`) && /-\d{4}(-W\d{2})?$/.test(a)));
      const tarih = benim
        .map((a) => k[a]!)
        .sort()
        .at(-1);
      // "Ara verip dönmek" ilerleme sayılmaz; haftalık ve özel gün rozetleri de çubuksuz.
      const sayilir =
        b.rule.op === "gte" && !b.rule.window && b.type !== "haftalik" && b.rule.metric !== "returnGapDays";
      oge = {
        rozet: b,
        gorsel: b.id,
        baslik: b.name,
        tarih,
        sayi: benim.length,
        kademe: 0,
        ilerleme: sayilir && !tarih ? { simdi: Math.min(x, b.rule.value), hedef: b.rule.value } : undefined,
      };
    }
    if (!gorunur(b, ay, oge.sayi > 0)) continue;
    const g = gruplar.get(b.group) ?? [];
    g.push(oge);
    gruplar.set(b.group, g);
  }
  return [...gruplar].map(([ad, ogeler]) => ({ ad, ogeler }));
}

/** Kazanılan rozet sayısı (tekrarlar ve kademeler dahil). */
export const kazanilanSayisi = (kayit: RozetKaydi | undefined) => Object.keys(kayit?.k ?? {}).length;
