import "server-only";
import { bildirimKayitlari } from "@/lib/bildirim/sunucu";
import { epostaOnaylilari } from "@/lib/eposta/sunucu";
import { gunNoTz } from "../zaman";
import { geriCagirmaListesi, type GeriCagirmaDurumu, type GeriCagirmaSatiri } from "../geriCagirma";
import { kullaniciVerisi } from "./veri";

/**
 * Geri çağırma listesi: kullanıcı özetleri (5 dk önbellek), bildirim abonelikleri ve durumları,
 * e-posta onayları. Sayfa da gönderim eylemleri de aynı listeyi kurar (eylem, sayfadaki sayıya değil
 * o anki duruma göre gönderir).
 */
export async function geriCagirmaVerisi(ms = Date.now()): Promise<{
  zaman: number;
  satirlar: GeriCagirmaSatiri[];
  bildirimOkundu: boolean;
  epostaOkundu: boolean;
}> {
  const [veri, kayitlar, onaylilar] = await Promise.all([
    kullaniciVerisi(),
    bildirimKayitlari().catch(() => null),
    epostaOnaylilari().catch(() => null),
  ]);
  const pushAcik = new Set<string>();
  const durum = new Map<string, GeriCagirmaDurumu>();
  for (const [uid, k] of kayitlar ?? []) {
    if (k.cihaz > 0) pushAcik.add(uid);
    durum.set(uid, k.durum);
  }
  const satirlar = geriCagirmaListesi(veri.kullanicilar, gunNoTz(ms), {
    pushAcik,
    epostaOnayli: onaylilar ?? new Set(),
    durum,
  });
  return { zaman: veri.zaman, satirlar, bildirimOkundu: !!kayitlar, epostaOkundu: !!onaylilar };
}
