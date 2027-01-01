import type { GeriBildirimCevabi, GeriBildirimIstegi } from "@/lib/sinav/toeflGeriBildirim";
import type { IeltsGeriBildirimCevabi, IeltsGeriBildirimIstegi } from "@/lib/sinav/ieltsGeriBildirim";
import type { AkademikGeriBildirimIstegi } from "@/lib/sinav/ieltsAcademicGeriBildirim";

export type { GeriBildirimCevabi, IeltsGeriBildirimCevabi };

/** Uç noktaya gönderir (oturum çereziyle). Hata, zaman aşımı ya da geçersiz cevapta "yok" döner; asla fırlatmaz. */
async function gonder<T extends { tamam: boolean }>(govde: unknown): Promise<T | { tamam: false; neden: "yok" }> {
  const iptal = new AbortController();
  const zaman = setTimeout(() => iptal.abort(), 25000);
  try {
    const r = await fetch("/api/toefl/geri-bildirim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(govde),
      signal: iptal.signal,
    });
    const c = (await r.json()) as T;
    return c && typeof c === "object" && "tamam" in c ? c : { tamam: false, neden: "yok" };
  } catch {
    return { tamam: false, neden: "yok" };
  } finally {
    clearTimeout(zaman);
  }
}

/** TOEFL Görev geri bildirimi. */
export const geriBildirimIste = (istek: GeriBildirimIstegi) => gonder<GeriBildirimCevabi>(istek);

/** IELTS Görev geri bildirimi (aynı uç nokta ve TOEFL'la ortak günlük sınır). */
export const ieltsGeriBildirimIste = (istek: Omit<IeltsGeriBildirimIstegi, "sinav">) =>
  gonder<IeltsGeriBildirimCevabi>({ sinav: "ielts", ...istek });

/** IELTS Academic Görev geri bildirimi (aynı uç nokta ve ortak günlük sınır). */
export const akademikGeriBildirimIste = (istek: Omit<AkademikGeriBildirimIstegi, "sinav" | "tur">) =>
  gonder<IeltsGeriBildirimCevabi>({ sinav: "ielts", tur: "academic", ...istek });
