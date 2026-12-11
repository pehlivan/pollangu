import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { DURUM_ADI } from "./filtre";
import type { KullaniciOzeti } from "./ozet";
import { gunTarihi } from "./zaman";

/**
 * CSV dışa aktarma. Türkçe Excel'in beklediği gibi ";" ayraç ve UTF-8 BOM kullanılır.
 * Hücre "=", "+", "-", "@" ile başlıyorsa başına ' konur (CSV formül enjeksiyonuna karşı).
 */
export function hucre(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const csvSatiri = (degerler: unknown[]) => degerler.map(hucre).join(";");

const tarih = (ms: number | null) => (ms ? new Date(ms).toISOString().slice(0, 10) : "");

export function kullanicilarCsv(liste: KullaniciOzeti[]): string {
  const baslik = [
    "Ad",
    "E-posta",
    "Kayıt tarihi",
    "Son giriş",
    "Son öğrenme günü",
    "Seviye",
    "CEFR",
    "Seviye ilerlemesi %",
    "Aşama",
    "XP",
    "Biten çiçek",
    "Biten yaprak",
    "Seri",
    "Durum",
    "Etiketler",
    ...BECERI_SIRASI.map((b) => `${BECERI_ADI[b]} doğru`),
  ];
  const satirlar = liste.map((o) =>
    csvSatiri([
      o.ad,
      o.eposta,
      tarih(o.kayit),
      tarih(o.sonGiris),
      o.sonOgrenmeGun !== null ? gunTarihi(o.sonOgrenmeGun) : "",
      o.seviyeAdi,
      o.cef,
      o.seviyeOrani,
      o.asama,
      o.xp,
      o.cicek,
      o.yaprak,
      o.seri,
      DURUM_ADI[o.durum],
      o.etiketler.join(", "),
      ...BECERI_SIRASI.map((b) => o.beceri[b].dogru),
    ]),
  );
  return "﻿" + [csvSatiri(baslik), ...satirlar].join("\r\n") + "\r\n";
}
