import type { DersPaketi, KalipIskeleti, OgeIskeleti } from "./sema";

/**
 * Kalıp ile yaprağı birleştirir. Kalıpta "…" boşluğu varsa (Almanca: "Ich … gern") yaprağın parçaları
 * boşluklara sırayla girer ("lese … Bücher" → "Ich lese gern Bücher"); yoksa Kalıp + " " + Kelime.
 */
export function birlestir(kalip: string, kelime: string): string {
  // Yaprak virgülle başlıyorsa ("Я не зна́ю" + ", где он живёт") virgül kalıba bitişir.
  if (!kalip.includes("…")) return /^[,،]/.test(kelime) ? `${kalip}${kelime}` : `${kalip} ${kelime}`;
  const k = kalip.split("…").map((x) => x.trim());
  const w = kelime.split("…").map((x) => x.trim());
  const o: string[] = [];
  k.forEach((p, i) => {
    if (p) o.push(p);
    if (i < k.length - 1 && w[i]) o.push(w[i]!);
  });
  // Yaprakta boşluktan fazla parça varsa (ya da kalıp boşlukla bitiyorsa) kalanlar sona eklenir.
  o.push(...w.slice(k.length - 1).filter(Boolean));
  return o.join(" ").replace(/ ([,.?!])/g, "$1");
}

/** Kalıbın ekranda gösterimi: boşluksuz kalıbın sonuna "…" eklenir ("I am …"); boşluklu kalıp olduğu gibi. */
export const kalipGosterimi = (kalip: string): string => (kalip.includes("…") ? kalip : `${kalip} …`);

/** Tam cümle: içerikte ayrıca yazılmışsa (`tam`, kelime sırası değişen cümleler) o, yoksa kalıp + yaprak. */
export const tamCumle = (kalip: Pick<KalipIskeleti, "kalip">, oge: OgeIskeleti): string =>
  oge.tam ?? birlestir(kalip.kalip, oge.kelime);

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
