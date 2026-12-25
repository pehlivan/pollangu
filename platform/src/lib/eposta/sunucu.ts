import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { EPOSTA_IZNI, IZIN_KOLEKSIYONU, izinCoz } from "./izin";

/** Yenilik/kampanya e-postasına onay vermiş kullanıcıların uid'leri (`users/{uid}/izin/eposta`, o == true). */
export async function epostaOnaylilari(): Promise<Set<string>> {
  const db = adminDb();
  if (!db) throw new Error("servis-hesabi-yok");
  const s = await db.collectionGroup(IZIN_KOLEKSIYONU).get();
  const uidler = new Set<string>();
  for (const d of s.docs) {
    const sahip = d.ref.parent.parent;
    if (d.id === EPOSTA_IZNI && sahip?.parent.id === "users" && izinCoz(d.data()).acik) uidler.add(sahip.id);
  }
  return uidler;
}
