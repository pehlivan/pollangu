import type { PaketIskeleti as DersPaketi } from "@/lib/icerik/sema";
import { haftaBasi } from "@/lib/lig/lig";
import { cicekActiMi, type Ilerleme } from "@/lib/ogrenme/ilerleme";
import type { PuanSecenegi } from "@/lib/ogrenme/cicekPuani";
import { sulamaGunu } from "@/lib/ogrenme/gunluk";
import { BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { HARF_BECERI, SAYAC, type Istat, type Sayaclar } from "@/lib/uygulama/istat";
import type { Beceri } from "@/lib/uygulama/kayit";

/**
 * Öğrencinin kendi istatistik paneli (Profil → İstatistiklerim). Yalnız var olan kayıttan okur:
 * günlük XP ve beceri sayaçları (`istat`, bütün diller birlikte), tamamlanan yapraklar (`done`, etkin dil).
 */

export type GunXp = { gun: number; xp: number };

export type BeceriOzeti = {
  beceri: Beceri;
  dogru: number;
  /** Yanlış denemeler + 2 yanlıştan sonra gösterilenler. */
  yanlis: number;
  /** 0–1; hiç deneme yoksa `null`. */
  oran: number | null;
};

export type KisiselIstat = {
  /** Son 7 gün, en eskisi başta (bugün sonda). */
  yediGun: GunXp[];
  hafta: { xp: number; dogru: number; dakika: number; gun: number; yaprak: number };
  /** Son 30 günün beceri başarıları, öğrenme sırasıyla. */
  beceriler: BeceriOzeti[];
  /** En düşük başarılı beceri (en az `ZAYIF_ESIK` deneme şartıyla); yoksa `null`. */
  enZayif: Beceri | null;
  /** Etkin dilde açtırılan çiçek (kalıp) ve tamamlanan cümle sayısı. */
  kalip: number;
  cumle: number;
  /** En iyi gün (son 120 gün) XP'si. */
  enIyiGun: number;
};

/** Bir becerinin "en zayıf" sayılabilmesi için gereken en az deneme (birkaç şanssız cevap yanıltmasın). */
export const ZAYIF_ESIK = 10;
export const BECERI_PENCERESI = 30;

const sayac = (gun: { b?: Record<string, Sayaclar> } | undefined, harf: string) => {
  const t = [0, 0, 0, 0, 0, 0];
  for (const [a, s] of Object.entries(gun?.b ?? {})) if (a[1] === harf) s.forEach((v, i) => (t[i]! += v));
  return t;
};

export function kisiselIstat(
  paket: DersPaketi,
  ilerleme: Ilerleme,
  istat: Istat | undefined,
  bugun: number,
  secenek?: PuanSecenegi,
): KisiselIstat {
  const ist = istat ?? {};
  const yediGun = Array.from({ length: 7 }, (_, i) => {
    const gun = bugun - 6 + i;
    return { gun, xp: Math.max(0, ist[String(gun)]?.x ?? 0) };
  });

  const bas = haftaBasi(bugun);
  const hafta = { xp: 0, dogru: 0, dakika: 0, gun: 0, yaprak: 0 };
  let saniye = 0;
  for (let g = bas; g <= bugun; g++) {
    const v = ist[String(g)];
    if (!v) continue;
    const xp = Math.max(0, v.x ?? 0);
    let dogru = 0;
    for (const s of Object.values(v.b ?? {})) {
      dogru += s[SAYAC.dogru];
      saniye += s[SAYAC.saniye];
    }
    hafta.xp += xp;
    hafta.dogru += dogru;
    if (xp > 0 || dogru > 0) hafta.gun++;
  }
  hafta.dakika = Math.round(saniye / 60);
  for (const d of Object.values(ilerleme.done)) {
    const g = sulamaGunu(d);
    if (g !== null && g >= bas && g <= bugun) hafta.yaprak++;
  }

  const beceriler: BeceriOzeti[] = BECERI_SIRASI.map((beceri) => {
    const harf = Object.entries(HARF_BECERI).find(([, b]) => b === beceri)![0];
    let dogru = 0;
    let yanlis = 0;
    for (let g = bugun - BECERI_PENCERESI + 1; g <= bugun; g++) {
      const t = sayac(ist[String(g)], harf);
      dogru += t[SAYAC.dogru]!;
      yanlis += t[SAYAC.yanlis]! + t[SAYAC.atlanan]!;
    }
    const n = dogru + yanlis;
    return { beceri, dogru, yanlis, oran: n ? dogru / n : null };
  });
  const adaylar = beceriler.filter((b) => b.dogru + b.yanlis >= ZAYIF_ESIK && b.oran !== null);
  const enZayif = adaylar.length ? adaylar.reduce((a, b) => (b.oran! < a.oran! ? b : a)).beceri : null;

  let kalip = 0;
  paket.seviyeler.forEach((s, lv) => {
    for (const k of s.kaliplar) if (cicekActiMi(ilerleme, lv, k, secenek)) kalip++;
  });

  const enIyiGun = Object.values(ist).reduce((m, v) => Math.max(m, v.x ?? 0), 0);

  return { yediGun, hafta, beceriler, enZayif, kalip, cumle: Object.keys(ilerleme.done).length, enIyiGun };
}
