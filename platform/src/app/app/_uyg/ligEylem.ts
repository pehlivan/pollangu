"use server";

import { ligVerisi } from "@/lib/lig/sunucu";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import type { LigTuru, LigVerisi } from "@/lib/lig/lig";

export type LigCevabi = {
  veri: LigVerisi;
  /** Girişli kullanıcının sunucudaki (birkaç dakika eski olabilen) değerleri; misafirde `null`. */
  ben: { uid: string; deger: Record<LigTuru, number> | null } | null;
} | null;

/** Lider tablosu. Misafirler de görür (giriş yapınca nerede olacaklarını görsünler). */
export async function ligGetir(): Promise<LigCevabi> {
  try {
    const k = await oturumKullanicisi();
    const { veri, benimSunucuDegerim } = await ligVerisi(k?.uid ?? null);
    return { veri, ben: k ? { uid: k.uid, deger: benimSunucuDegerim } : null };
  } catch (e) {
    console.error("ligGetir", (e as Error).message);
    return null;
  }
}
