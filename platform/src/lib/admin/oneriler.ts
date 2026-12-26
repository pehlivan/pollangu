import type { GrupKodu } from "./geriCagirma";

/**
 * Genel bakışın en üstündeki "Bugün ne yapmalı?" kartı: veriden kurala dayalı en fazla 3 öneri.
 * Yapay zekâ yok, tahmin yok: her öneri bir sayıya ve o sayının olduğu sayfaya bağlanır.
 */

export type Oneri = {
  /** Sıralama: küçük olan önce. */
  oncelik: number;
  simge: string;
  baslik: string;
  aciklama: string;
  bag: string;
  dugme: string;
};

export type OneriGirdisi = {
  /** Geri çağırma: grup başına bugün ulaşılabilecek (14 gün sınırı dolmuş, push ya da e-posta kanalı olan) kişi. */
  geriCagirma: Record<GrupKodu, number> | null;
  /** Son 7 gün ve ondan önceki 7 günde yeni kayıt. */
  kayit: { son7: number; onceki7: number };
  /** En az 3 kişinin başladığı, bitirme oranı düşük çiçek sayısı. */
  sorunluCicek: number;
  /** Son 30 günde başarısı en düşük beceri (en az `ZAYIF_BECERI_DENEME` deneme). */
  zayifBeceri: { ad: string; basari: number; deneme: number } | null;
};

export const EN_FAZLA_ONERI = 3;
/** Kayıt düşüşü önerisi: önceki 7 günde en az bu kadar kayıt varken. */
export const KAYIT_DUSUS_TABANI = 5;
/** Kayıt düşüşü önerisi: önceki 7 güne göre bu oranda ya da daha fazla düşüş. */
export const KAYIT_DUSUS_ORANI = 0.3;
/** Zayıf beceri önerisi: başarı bu oranın altında. */
export const ZAYIF_BECERI_ORANI = 0.6;
export const ZAYIF_BECERI_DENEME = 20;

const yuzde = (n: number) => `%${Math.round(n * 100)}`;

export function bugunOnerileri(g: OneriGirdisi): Oneri[] {
  const o: Oneri[] = [];
  const gc = g.geriCagirma;
  if (gc && gc.g3 + gc.g7 > 0) {
    o.push({
      oncelik: 1,
      simge: "🪃",
      baslik: `${gc.g3 + gc.g7} kişi 3–13 gündür çalışmıyor`,
      aciklama:
        "Ara uzamadan hatırlatmak en çok işe yarayan an. Bildirimi açık ya da e-posta onayı olan ve son 14 günde çağrılmamış kişiler.",
      bag: gc.g3 > 0 ? "/admin/geri-cagirma?grup=g3" : "/admin/geri-cagirma?grup=g7",
      dugme: "Geri çağır",
    });
  }
  const { son7, onceki7 } = g.kayit;
  if (onceki7 >= KAYIT_DUSUS_TABANI && son7 <= onceki7 * (1 - KAYIT_DUSUS_ORANI)) {
    o.push({
      oncelik: 2,
      simge: "📉",
      baslik: `Yeni kayıt ${yuzde((onceki7 - son7) / onceki7)} düştü`,
      aciklama: `Son 7 günde ${son7}, önceki 7 günde ${onceki7} kayıt. Hangi kaynağın azaldığına huniden bak.`,
      bag: "/admin/huni",
      dugme: "Huniye bak",
    });
  }
  if (gc && gc.baslamadi > 0) {
    o.push({
      oncelik: 3,
      simge: "🌱",
      baslik: `${gc.baslamadi} kişi kayıt olup hiç başlamadı`,
      aciklama: "İlk çiçeğe davet etmek için hazır mesaj geri çağırma sayfasında.",
      bag: "/admin/geri-cagirma?grup=baslamadi",
      dugme: "Davet et",
    });
  }
  if (g.sorunluCicek > 0) {
    o.push({
      oncelik: 4,
      simge: "🥀",
      baslik: `${g.sorunluCicek} çiçekte bitirme oranı düşük`,
      aciklama: "Başlayanların çoğu bitiremiyor; cümleler zor ya da çeviriler kafa karıştırıyor olabilir.",
      bag: "/admin/ogrenme",
      dugme: "Çiçeklere bak",
    });
  }
  const z = g.zayifBeceri;
  if (z && z.deneme >= ZAYIF_BECERI_DENEME && z.basari < ZAYIF_BECERI_ORANI) {
    o.push({
      oncelik: 5,
      simge: "🎯",
      baslik: `${z.ad} başarısı ${yuzde(z.basari)}`,
      aciklama: `Son 30 günde ${z.deneme} denemede en zayıf beceri. Hangi seviyede zorlandıklarına beceri sayfasından bak.`,
      bag: "/admin/beceriler?aralik=30",
      dugme: "Becerilere bak",
    });
  }
  return o.sort((a, b) => a.oncelik - b.oncelik).slice(0, EN_FAZLA_ONERI);
}
