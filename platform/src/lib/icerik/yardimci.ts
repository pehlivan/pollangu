import type { DersPaketi, KalipIskeleti, OgeIskeleti } from "./sema";

/** Tam cümle = Kalıp + " " + Kelime */
export const tamCumle = (kalip: Pick<KalipIskeleti, "kalip">, oge: OgeIskeleti): string =>
  `${kalip.kalip} ${oge.kelime}`;

/**
 * İlerleme anahtarı: `seviyeIndeksi|Grup|tam cümle`.
 * Eski sitedeki (`js/app.js`) anahtarla birebir aynıdır; kullanıcı ilerlemesi bu sayede taşınır.
 */
export const ilerlemeAnahtari = (
  seviye: number,
  kalip: Pick<KalipIskeleti, "grup" | "kalip">,
  oge: OgeIskeleti,
): string => `${seviye}|${kalip.grup}|${tamCumle(kalip, oge)}`;

/** Ekranda gösterilecek grup başlığı: "Flower 01 | Daily routines" → "Daily routines". */
export const grupBasligi = (grup: string): string => (grup.includes("|") ? grup.split("|")[1]!.trim() : grup);

export type IcerikSorunu = { yer: string; mesaj: string };

/** Şemanın ötesindeki içerik kuralları: tekrar eden kalıp/cümle olmamalı. */
export function icerikSorunlari(paket: DersPaketi): IcerikSorunu[] {
  const sorunlar: IcerikSorunu[] = [];
  paket.seviyeler.forEach((sv, si) => {
    const kaliplar = new Set<string>();
    const anahtarlar = new Set<string>();
    sv.kaliplar.forEach((k, ki) => {
      const kid = `${k.grup}¦${k.kalip}`;
      if (kaliplar.has(kid)) sorunlar.push({ yer: `${sv.ad} #${ki}`, mesaj: `Tekrar eden çiçek: ${kid}` });
      kaliplar.add(kid);
      for (const o of k.ogeler) {
        const a = ilerlemeAnahtari(si, k, o);
        if (anahtarlar.has(a)) sorunlar.push({ yer: `${sv.ad} #${ki}`, mesaj: `Tekrar eden cümle: ${tamCumle(k, o)}` });
        anahtarlar.add(a);
      }
    });
  });
  return sorunlar;
}
