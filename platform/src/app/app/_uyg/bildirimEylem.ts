"use server";

import { denemeGonder } from "@/lib/bildirim/sunucu";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";

/** Profildeki "Deneme bildirimi gönder": yalnız giriş yapan kullanıcının kendi cihazlarına. */
export async function denemeBildirimi(): Promise<number | null> {
  const k = await oturumKullanicisi();
  if (!k) return null;
  try {
    return await denemeGonder(k.uid);
  } catch (e) {
    console.error("denemeBildirimi", (e as Error).message);
    return null;
  }
}
