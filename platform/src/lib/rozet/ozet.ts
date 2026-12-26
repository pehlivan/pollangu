/**
 * Özet kartı (talimat 9. madde): pazartesi geçen hafta, ayın 1'inde geçen ay için kazanılan rozetler
 * (rozetOzeti), o dönemin çiçek ve güneş sayısı, en iyi lig sırası ve sıradaki rozete kalan.
 *
 * Kaynaklar: çiçek = dönemde sulanan yaprak / 8 (`rozet.y`, monthFlowers ile aynı), güneş = günlük
 * XP toplamı (`istat`), lig sırası = sunucunun geriye dönük hesabı (`gecmisLigGetir`; misafirde yok).
 */
import { tx } from "@/lib/arayuz/dil";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import type { HaftaSirasi } from "@/lib/lig/lig";
import type { PuanSecenegi } from "@/lib/ogrenme/cicekPuani";
import { CICEK_YAPRAK, gunNo } from "@/lib/ogrenme/gunluk";
import { anahtardanKimlik, isoHafta, rozetOzeti, type Kural } from "./rozet";
import { gecenPazartesi, rozetVerisi, type RozetGirdisi } from "./rozetKaydi";
import { dildeKayit, rozetVitrini } from "./vitrin";

export type OzetTuru = "hafta" | "ay";
export type Donem = {
  tur: OzetTuru;
  /** İlk ve son gün numarası (dahil). */
  bas: number;
  son: number;
  /** "Görüldü" anahtarı: "h:2026-W51" ya da "a:2026-11". */
  anahtar: string;
};

export type DonemOzeti = Donem & {
  baslik: string;
  aralik: string;
  rozetSayisi: number;
  /** Kazanılan rozetlerin görsel kimlikleri (kademe @n ile), en fazla 8. */
  rozetler: string[];
  cicek: number;
  gunes: number;
  enIyiSira: { sira: number; oyuncu: number } | null;
  siradaki: { id: string; ad: string; kalan: number; birim: string } | null;
};

const GUN_MS = 864e5;
const tarih = (gun: number) => new Date(gun * GUN_MS).toISOString().slice(0, 10);
const AYLAR = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(" ");
const ayAdi = (gun: number) => tx(AYLAR[new Date(gun * GUN_MS).getUTCMonth()]!);
const gunu = (gun: number) => new Date(gun * GUN_MS).getUTCDate();

/**
 * Bugün özet günü mü: ayın 1'i geçen ay (öncelikli), pazartesi geçen hafta; değilse `null`.
 * `zorla` (deneme için, adresteki `?ozet=hafta|ay`): günü beklemeden geçen hafta / geçen ay.
 */
export function ozetDonemi(simdi: Date, zorla?: OzetTuru): Donem | null {
  if (zorla === "ay" || (!zorla && simdi.getDate() === 1)) {
    const bas = gunNo(new Date(simdi.getFullYear(), simdi.getMonth() - 1, 1, 12));
    const son = gunNo(new Date(simdi.getFullYear(), simdi.getMonth(), 0, 12));
    return { tur: "ay", bas, son, anahtar: `a:${tarih(bas).slice(0, 7)}` };
  }
  if (zorla === "hafta" || simdi.getDay() === 1) {
    const bas = gecenPazartesi(simdi);
    return { tur: "hafta", bas, son: bas + 6, anahtar: `h:${isoHafta(new Date(simdi.getTime() - 7 * GUN_MS))}` };
  }
  return null;
}

/** "2026-W51" haftasının pazar gününün numarası. */
function isoHaftaPazari(yil: number, hafta: number): number {
  const ocak4 = Date.UTC(yil, 0, 4) / GUN_MS;
  const gun = (new Date(ocak4 * GUN_MS).getUTCDay() + 6) % 7;
  return ocak4 - gun + 7 * (hafta - 1) + 6;
}

/**
 * Rozetin ait olduğu gün: haftalık rozet pazartesi kazanılır ama geçen haftaya aittir (anahtarındaki
 * haftanın pazarı); öbürleri kazanma günü.
 */
function donemTarihi(anahtar: string, kazanma: string): string {
  const h = /-(\d{4})-W(\d{2})$/.exec(anahtar);
  return h ? tarih(isoHaftaPazari(Number(h[1]), Number(h[2]))) : kazanma;
}

const BIRIM: Record<string, string> = {
  flowersBloomed: "çiçek",
  levelFlowers: "çiçek",
  monthFlowers: "çiçek",
  totalXp: "güneş",
  monthXp: "güneş",
  streakDays: "gün",
  goalStreakDays: "gün",
  monthActiveDays: "gün",
  activeDaysBetween: "gün",
  vocabCount: "kelime",
  lessonsCompleted: "yaprak",
};

/** Sıradaki rozet: ilerlemesi en yüksek, henüz kazanılmamış rozet (günlük sıfırlananlar hariç). */
function siradakiRozet(g: RozetGirdisi, paket: PaketIskeleti, simdi: Date, secenek?: PuanSecenegi) {
  const v = rozetVerisi(g, paket, simdi, secenek);
  let en: { id: string; ad: string; kalan: number; birim: string; oran: number; hedef: number } | null = null;
  for (const grup of rozetVitrini(g.rozet, v, g.lang || "en"))
    for (const o of grup.ogeler) {
      const birim = BIRIM[(o.rozet.rule as Kural).metric];
      if (!o.ilerleme || !birim || o.ilerleme.simdi >= o.ilerleme.hedef) continue;
      const oran = o.ilerleme.simdi / o.ilerleme.hedef;
      if (en && (oran < en.oran || (oran === en.oran && o.ilerleme.hedef >= en.hedef))) continue;
      const kademe = o.rozet.stages ? o.rozet.stages[o.kademe] : undefined;
      en = {
        id: o.rozet.stages ? `${o.rozet.id}@${o.kademe + 1}` : o.rozet.id,
        ad:
          kademe && o.kademe + 1 < o.rozet.stages!.length
            ? `${tx(o.rozet.name)} (${tx(kademe.title)})`
            : tx(o.rozet.name),
        kalan: o.ilerleme.hedef - o.ilerleme.simdi,
        birim,
        oran,
        hedef: o.ilerleme.hedef,
      };
    }
  return en && { id: en.id, ad: en.ad, kalan: en.kalan, birim: en.birim };
}

/** Dönemin özeti. Dönemde hiç güneş ve rozet yoksa `null` (gösterilecek bir şey yok). */
export function donemOzeti(
  g: RozetGirdisi,
  paket: PaketIskeleti,
  simdi: Date,
  donem: Donem,
  lig?: HaftaSirasi[],
  secenek?: PuanSecenegi,
): DonemOzeti | null {
  const { bas, son } = donem;
  const ic = (d: number) => d >= bas && d <= son;
  const kazanilan = Object.entries(dildeKayit(g.rozet, g.lang || "en")).map(([anahtar, t]) => ({
    anahtar,
    tarih: donemTarihi(anahtar, t),
  }));
  const oz = rozetOzeti(kazanilan, tarih(bas), tarih(son));
  const yaprak = Object.entries(g.rozet?.y ?? {})
    .filter(([d]) => ic(Number(d)))
    .reduce((t, [, n]) => t + n, 0);
  const gunes = Object.entries(g.istat ?? {})
    .filter(([d]) => ic(Number(d)))
    .reduce((t, [, v]) => t + Math.max(0, Math.round(v.x ?? 0)), 0);
  if (!gunes && !oz.sayi) return null;
  // Ay özetinde pazarı o aya düşen haftalar sayılır.
  const siralar = (lig ?? []).filter((h) => h.sira && ic(h.bas + 6));
  const enIyi = siralar.sort((a, b) => a.sira! - b.sira!)[0];
  const ayni = ayAdi(bas) === ayAdi(son);
  return {
    ...donem,
    baslik: donem.tur === "ay" ? tx("{ay} özeti", { ay: ayAdi(bas) }) : tx("Haftanın özeti"),
    aralik:
      donem.tur === "ay"
        ? `${ayAdi(bas)} ${tarih(bas).slice(0, 4)}`
        : `${gunu(bas)}${ayni ? "" : ` ${ayAdi(bas)}`}–${gunu(son)} ${ayAdi(son)}`,
    rozetSayisi: oz.sayi,
    rozetler: oz.liste
      .sort((a, b) => a.tarih.localeCompare(b.tarih))
      .slice(0, 8)
      .map((e) => anahtardanKimlik(e.anahtar)),
    cicek: Math.floor(yaprak / CICEK_YAPRAK),
    gunes,
    enIyiSira: enIyi ? { sira: enIyi.sira!, oyuncu: enIyi.oyuncu } : null,
    siradaki: siradakiRozet(g, paket, simdi, secenek),
  };
}
