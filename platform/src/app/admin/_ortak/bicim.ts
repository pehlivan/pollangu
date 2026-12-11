import type { Beceri } from "@/lib/uygulama/kayit";
import { gunEtiketi, bugunNo } from "@/lib/admin/zaman";

/** Ekranda sayı ve tarih biçimleri (Türkçe). */

export const sayi = (n: number | null | undefined, basamak = 0) =>
  n === null || n === undefined
    ? "—"
    : n.toLocaleString("tr-TR", { maximumFractionDigits: basamak, minimumFractionDigits: 0 });

/** 0–1 arası oranı yüzdeye çevirir. */
export const yuzde = (oran: number | null | undefined, basamak = 0) =>
  oran === null || oran === undefined ? "—" : `%${sayi(oran * 100, basamak)}`;

export const tarih = (ms: number | null | undefined, saat = false) =>
  ms
    ? new Date(ms).toLocaleString("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(saat ? { hour: "2-digit", minute: "2-digit" } : {}),
        timeZone: "Europe/Istanbul",
      })
    : "—";

/** Gün numarasına göre "bugün", "dün", "5 gün önce". */
export function gunOnce(gun: number | null | undefined, bugun = bugunNo()) {
  if (gun === null || gun === undefined) return "—";
  const f = bugun - gun;
  if (f <= 0) return "Bugün";
  if (f === 1) return "Dün";
  if (f < 30) return `${f} gün önce`;
  return gunEtiketi(gun, true);
}

export const sure = (sn: number | null | undefined) => {
  if (sn === null || sn === undefined) return "—";
  if (sn < 60) return `${Math.round(sn)} sn`;
  if (sn < 3600) return `${Math.round(sn / 60)} dk`;
  return `${sayi(sn / 3600, 1)} sa`;
};

/** Beceri renkleri (renk körlüğüne göre doğrulandı); her zaman adıyla birlikte gösterilir. */
export const BECERI_RENK: Record<Beceri, string> = {
  listening: "#00899e",
  reading: "#b97f00",
  writing: "#e0507a",
  speaking: "#5b5fc7",
};
export const BECERI_SIMGE: Record<Beceri, string> = { listening: "🎧", reading: "📖", writing: "✍️", speaking: "🎤" };
export const BECERI_EN: Record<Beceri, string> = {
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
};
