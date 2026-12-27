"use server";

import { ligGecmisi, ligVerisi } from "@/lib/lig/sunucu";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import type { HaftaSirasi, LigSatiri, LigTuru, LigVerisi } from "@/lib/lig/lig";
import type { KademeBilgisi } from "@/lib/lig/kademe";

export type LigCevabi = {
  veri: LigVerisi;
  /** Girişli kullanıcının sunucudaki (birkaç dakika eski olabilen) değerleri; misafirde `null`. */
  ben: { uid: string; deger: Record<LigTuru, number> | null } | null;
  /** Kademeli lig: girişli kullanıcının bu haftaki grubu (bayrak kapalı, misafir ya da gizliyse `null`). */
  kademe?: KademeBilgisi | null;
  /** Geçen haftanın ilk 3'ü (`deger` = o haftanın XP'si) ve oyuncu sayısı. */
  gecenHafta?: { kazananlar: LigSatiri[]; oyuncu: number } | null;
} | null;

/** Lider tablosu. Misafirler de görür (giriş yapınca nerede olacaklarını görsünler). */
export async function ligGetir(): Promise<LigCevabi> {
  try {
    const k = await oturumKullanicisi();
    const { veri, benimSunucuDegerim, kademe, gecenHafta } = await ligVerisi(k?.uid ?? null);
    return { veri, ben: k ? { uid: k.uid, deger: benimSunucuDegerim } : null, kademe, gecenHafta };
  } catch (e) {
    console.error("ligGetir", (e as Error).message);
    return null;
  }
}

/**
 * Girişli kullanıcının biten son haftalardaki lig sırası (lig rozetleri ve özet kartı için).
 * Misafirde boş liste; sunucu hatasında `null` (haftalık denetim sonraki açılışa kalır).
 */
export async function gecmisLigGetir(): Promise<HaftaSirasi[] | null> {
  try {
    const k = await oturumKullanicisi();
    if (!k) return [];
    return await ligGecmisi(k.uid);
  } catch (e) {
    console.error("gecmisLigGetir", (e as Error).message);
    return null;
  }
}
