import type { DersPaketi, PaketIskeleti } from "./sema";

/**
 * Çevirisiz paket iskeleti. Uygulama açılışta yalnız bunu alır (ilerleme ve kilitler için yeterli);
 * Türkçe çeviriler seviye seçilince ayrıca yüklenir.
 */
export const paketIskeleti = (p: DersPaketi): PaketIskeleti => ({
  kaynakDil: p.kaynakDil,
  hedefDil: p.hedefDil,
  seviyeler: p.seviyeler.map((s) => ({
    ad: s.ad,
    cef: s.cef,
    kaliplar: s.kaliplar.map((k) => ({
      grup: k.grup,
      kalip: k.kalip,
      ogeler: k.ogeler.map((o) => (o.tam ? { kelime: o.kelime, tam: o.tam } : { kelime: o.kelime })),
    })),
  })),
});
