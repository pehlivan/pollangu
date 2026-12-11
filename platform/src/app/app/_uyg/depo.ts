"use client";

import { useSyncExternalStore } from "react";
import { gunDizesi, seriGuncelle } from "@/lib/ogrenme/ilerleme";
import { bugunkuXpEkle, gunNo } from "@/lib/ogrenme/gunluk";
import { DEPO_ANAHTARI, bosKayit, kayitOku, type Kayit } from "@/lib/uygulama/kayit";

/**
 * Misafir modu deposu: durum localStorage'da tutulur, Firebase gerekmez.
 * Sunucuda (ön işleme) kayıt yoktur (`null`); istemci yüklenince okunur.
 */
let kayit: Kayit | null = null;
const dinleyiciler = new Set<() => void>();

function oku(): Kayit {
  if (kayit === null) {
    try {
      kayit = kayitOku(localStorage.getItem(DEPO_ANAHTARI));
    } catch {
      kayit = bosKayit();
    }
  }
  return kayit;
}

function yaz(yeni: Kayit | null) {
  kayit = yeni ?? bosKayit();
  try {
    if (yeni) localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(yeni));
    else localStorage.removeItem(DEPO_ANAHTARI);
  } catch {
    /* gizli sekme / kota: oturum içinde çalışmaya devam et */
  }
  dinleyiciler.forEach((f) => f());
}

function abone(f: () => void) {
  dinleyiciler.add(f);
  const baskaSekme = (e: StorageEvent) => {
    if (e.key !== DEPO_ANAHTARI) return;
    kayit = kayitOku(e.newValue);
    f();
  };
  addEventListener("storage", baskaSekme);
  return () => {
    dinleyiciler.delete(f);
    removeEventListener("storage", baskaSekme);
  };
}

/** Kayıt; sunucuda ve ilk hidrasyonda `null`. */
export const useKayit = (): Kayit | null => useSyncExternalStore(abone, oku, () => null);

/** Kaydı değiştirir ve saklar. */
export const guncelle = (f: (k: Kayit) => Kayit) => yaz(f(oku()));

/** Doğru cevap: cümleyi tamamlandı say (değer: sulandığı gün), +XP, günlük seri. */
export const dogruCevap = (anahtar: string, xp: number) =>
  guncelle((k) => ({
    ...k,
    xp: k.xp + xp,
    done: { ...k.done, [anahtar]: gunNo(new Date()) },
    bugun: bugunkuXpEkle(k.bugun, xp, gunDizesi(new Date())),
    streak: seriGuncelle(k.streak, new Date()),
  }));

/** Bu cihazdaki tüm ilerlemeyi siler. */
export const sifirla = () => yaz(null);

/** Yedekten yüklenen kaydı olduğu gibi yazar. */
export const kayitYaz = (k: Kayit) => yaz(k);
