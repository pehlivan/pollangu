import type { GeriBildirimCevabi, GeriBildirimIstegi } from "@/lib/sinav/toeflGeriBildirim";

export type { GeriBildirimCevabi };

/** Geri bildirim ister (oturum çereziyle). Hata, zaman aşımı ya da geçersiz cevapta "yok" döner; asla fırlatmaz. */
export async function geriBildirimIste(istek: GeriBildirimIstegi): Promise<GeriBildirimCevabi> {
  const iptal = new AbortController();
  const zaman = setTimeout(() => iptal.abort(), 25000);
  try {
    const r = await fetch("/api/toefl/geri-bildirim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(istek),
      signal: iptal.signal,
    });
    const c = (await r.json()) as GeriBildirimCevabi;
    return c && typeof c === "object" && "tamam" in c ? c : { tamam: false, neden: "yok" };
  } catch {
    return { tamam: false, neden: "yok" };
  } finally {
    clearTimeout(zaman);
  }
}
