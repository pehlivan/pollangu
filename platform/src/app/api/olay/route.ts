import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { kaynakAnahtari, olayCoz, olcumYazilsinMi, sayacAnahtari, trGunu } from "@/lib/olcum/olcum";

/*
 * Huni sayacı: yalnız günlük toplamı artırır (`olcum/{gün}`; huni adımlarında kaynağa göre de), kim
 * olduğunu yazmaz. Başka siteden
 * gelen istek ve bilinmeyen olay sayılmaz. Firebase yönetici bilgisi yoksa (yerel, test) hiçbir şey
 * yapmaz.
 */
export async function POST(istek: Request): Promise<Response> {
  const bos = new Response(null, { status: 204 });
  // Önizlemelerde de Firebase yönetici bilgisi var; sayaç yalnız canlı sitede (production) yazılır.
  if (!olcumYazilsinMi(process.env.VERCEL_ENV)) return bos;
  const kaynak = istek.headers.get("origin");
  if (kaynak && new URL(kaynak).host !== new URL(istek.url).host) return bos;
  const metin = await istek.text();
  if (metin.length > 300) return bos;
  let govde: unknown;
  try {
    govde = JSON.parse(metin);
  } catch {
    return bos;
  }
  const olay = olayCoz(govde);
  const db = adminDb();
  if (!olay || !db) return bos;
  const ka = kaynakAnahtari(olay.ad, olay.kaynak);
  try {
    await db
      .collection("olcum")
      .doc(trGunu(new Date()))
      .set(
        {
          s: { [sayacAnahtari(olay.ad, olay.deger)]: FieldValue.increment(1) },
          ...(ka ? { k: { [ka]: FieldValue.increment(1) } } : {}),
        },
        { merge: true },
      );
  } catch (e) {
    console.error("olcum: yazılamadı", (e as Error).message);
  }
  return bos;
}
