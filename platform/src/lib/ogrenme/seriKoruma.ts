/**
 * Seri koruma (bayrak `seriKoruma`): bugün henüz çalışmamış ve serisi en az `SERI_KORUMA_EN_AZ` gün
 * olan kullanıcıya, serisinin bu gece ne olacağını doğru söyleyen tek cümle. Hem akşam bildiriminde
 * hem Bugün'deki akşam kartında aynı metin kullanılır. Saf ve testlidir; yeni kayıt yok.
 */
import { tx, cevir, type ArayuzDili } from "@/lib/arayuz/dil";
import { suregelenSeri, tarihKaydir, type Ilerleme } from "./ilerleme";

export const SERI_KORUMA_EN_AZ = 3;
/** Uygulamadaki kart bu saatten (yerel) sonra görünür. */
export const SERI_KORUMA_SAATI = 18;

export type SeriTehlikesi = {
  seri: number;
  /** Bugün de kaçırılırsa seri dondurma bu geceyi kapatır (seri yarın hâlâ sürer). */
  dondurmaKurtarir: boolean;
};

/** Bugün çalışılmadıysa ve seri ≥3 ise tehlike bilgisi; değilse `null`. */
export function seriTehlikesi(streak: Ilerleme["streak"], bugun: string): SeriTehlikesi | null {
  if (!streak?.last || streak.last === bugun) return null;
  const seri = suregelenSeri(streak, bugun);
  if (seri < SERI_KORUMA_EN_AZ) return null;
  // Bugün de çalışmazsa: yarın seri hâlâ sürüyor mu (dondurma bugünü kapatabilir mi)?
  return { seri, dondurmaKurtarir: suregelenSeri(streak, tarihKaydir(bugun, 1)) > 0 };
}

const BASLIK = "💧 {n} günlük serin bu gece bitiyor";
const GOVDE = "Gece yarısından önce bir yaprak sulaman yeter.";
const BASLIK_DONDURMA = "💧 {n} günlük serin seni bekliyor";
const GOVDE_DONDURMA =
  "Bu geceyi 🧊 seri dondurma kapatır, ama yarın da sulamazsan serin biter. Bugün bir yaprak yeter.";

/** Bildirim metni (abonenin dilinde). */
export function seriKorumaMesaji(t: SeriTehlikesi, dil: ArayuzDili = "tr"): { baslik: string; govde: string } {
  const d = { n: t.seri };
  return t.dondurmaKurtarir
    ? { baslik: cevir(BASLIK_DONDURMA, dil, d), govde: cevir(GOVDE_DONDURMA, dil) }
    : { baslik: cevir(BASLIK, dil, d), govde: cevir(GOVDE, dil) };
}

/** Uygulamadaki kartın metni (arayüz dilinde). */
export function seriKorumaKarti(t: SeriTehlikesi): { baslik: string; govde: string } {
  const d = { n: t.seri };
  return t.dondurmaKurtarir
    ? { baslik: tx(BASLIK_DONDURMA, d), govde: tx(GOVDE_DONDURMA) }
    : { baslik: tx(BASLIK, d), govde: tx(GOVDE) };
}

/** Kart görünsün mü: akşam saati ve tehlike var. */
export const seriKorumaKartiGorunsunMu = (t: SeriTehlikesi | null, saat: number) => !!t && saat >= SERI_KORUMA_SAATI;
