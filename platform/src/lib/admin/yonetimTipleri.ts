import { z } from "zod";
import { tarihGun } from "./zaman";

/** Yönetici verisinin tipleri ve form doğrulaması (saf, testli). */

export type KullaniciNot = { id: string; metin: string; zaman: number; yazan: string | null };
export type KullaniciNotlari = { etiketler: string[]; notlar: KullaniciNot[] };

export type Segment = {
  id: string;
  ad: string;
  aciklama: string;
  filtre: Record<string, string>;
  olusturan: string | null;
  zaman: number;
};

export type KampanyaDurumu = "taslak" | "aktif" | "bitti";
export type Kampanya = {
  id: string;
  ad: string;
  aciklama: string;
  /** Hedef: kaydedilmiş segment, hazır grup ya da herkes. */
  hedefTur: "segment" | "grup" | "hepsi";
  hedefKod: string;
  avantaj: string;
  baslangic: string;
  bitis: string;
  durum: KampanyaDurumu;
  /**
   * Gönderim kanalı. Şimdilik yalnızca "yok": panel hiçbir kullanıcıya mesaj göndermez.
   * İleride e-posta/push eklendiğinde her gönderim ayrıca yönetici onayı isteyecek.
   */
  kanal: "yok";
  olusturan: string | null;
  olusturma: number;
  guncelleme: number;
};

export type IslemKaydi = {
  id: string;
  zaman: number | null;
  adminEposta: string | null;
  islem: string;
  hedef: string | null;
  ayrinti: Record<string, string | number | boolean | null> | null;
};

export const ETIKET_SINIRI = 20;

/**
 * Büyük/küçük harf duyarsız karşılaştırma anahtarı. Türkçe ve İngilizce metin karışık olduğu için
 * I/ı/İ/i aynı sayılır ("VIP" = "vip", "IŞIK" = "ışık").
 */
export const katla = (s: string) => s.replace(/[İIı]/g, "i").toLowerCase().normalize("NFC");

/** Etiket listesi: virgülle ayrılmış, kırpılmış, tekil, en fazla 20 etiket × 30 karakter. */
export function etiketleriCoz(ham: string): string[] {
  const goruldu = new Set<string>();
  const o: string[] = [];
  for (const p of ham.split(",")) {
    const e = p.trim().replace(/\s+/g, " ").slice(0, 30);
    const k = katla(e);
    if (!e || goruldu.has(k)) continue;
    goruldu.add(k);
    o.push(e);
    if (o.length >= ETIKET_SINIRI) break;
  }
  return o;
}

export const NotSema = z.string().trim().min(1, "Not boş olamaz").max(2000, "Not en fazla 2000 karakter");

export const SegmentSema = z.object({
  ad: z.string().trim().min(2, "Ad en az 2 karakter").max(60),
  aciklama: z.string().trim().max(200).default(""),
});

const Tarih = z.string().refine((t) => tarihGun(t) !== null, "Geçerli bir tarih seç");

export const KampanyaSema = z
  .object({
    ad: z.string().trim().min(2, "Kampanya adı en az 2 karakter").max(80),
    aciklama: z.string().trim().max(1000).default(""),
    hedefTur: z.enum(["segment", "grup", "hepsi"]),
    hedefKod: z.string().trim().max(80).default(""),
    avantaj: z.string().trim().max(200).default(""),
    baslangic: Tarih,
    bitis: Tarih,
    durum: z.enum(["taslak", "aktif", "bitti"]),
  })
  .refine((k) => k.bitis >= k.baslangic, { message: "Bitiş başlangıçtan önce olamaz", path: ["bitis"] })
  .refine((k) => k.hedefTur === "hepsi" || k.hedefKod.length > 0, { message: "Hedef grup seç", path: ["hedefKod"] });

/** Ekranda gösterilen durum: aktif işaretli ama bitiş tarihi geçmişse "sona erdi", başlamamışsa "planlandı". */
export function kampanyaGorunenDurum(k: Pick<Kampanya, "durum" | "baslangic" | "bitis">, bugun: string) {
  if (k.durum === "taslak") return "Taslak";
  if (k.durum === "bitti" || k.bitis < bugun) return "Sona erdi";
  if (k.baslangic > bugun) return "Planlandı";
  return "Aktif";
}
