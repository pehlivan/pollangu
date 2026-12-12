"use client";

import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { KelimeSozluguSema, type KelimeSozlugu } from "@/lib/kelime/sozluk";

/** İçerik indirmeleri (seviye çevirileri, kelime sözlüğü) bir kez yapılır ve saklanır. */
const onbellek = new Map<string, Promise<unknown>>();
function getir<T>(yol: string, coz: (v: unknown) => T): Promise<T> {
  let s = onbellek.get(yol) as Promise<T> | undefined;
  if (!s) {
    s = fetch(yol).then(async (r) => {
      if (!r.ok) throw new Error(`İçerik yüklenemedi (${r.status})`);
      return coz(await r.json());
    });
    s.catch(() => onbellek.delete(yol));
    onbellek.set(yol, s);
  }
  return s;
}

/** Bir dil çiftinin çevirisiz iskeleti ("tr-es"); dil değişince istenir. */
export const paketIskeletiYukle = (cift: string): Promise<PaketIskeleti> =>
  getir(`/icerik/${cift}/iskelet`, (v) => v as PaketIskeleti);

/** Seviye içeriği (çevirilerle). */
export const seviyeYukle = (paket: PaketIskeleti, sv: number): Promise<Seviye> =>
  getir(`/icerik/${paket.kaynakDil}-${paket.hedefDil}/${sv}`, (v) => v as Seviye);

/** Kelime Bahçem sözlüğü. */
export const sozlukYukle = (paket: PaketIskeleti): Promise<KelimeSozlugu> =>
  getir(`/icerik/kelimeler/${paket.kaynakDil}-${paket.hedefDil}`, (v) => KelimeSozluguSema.parse(v));
