import type { Beceri } from "@/lib/uygulama/kayit";

/**
 * Dört beceri, öğrenme sırasıyla: önce duy, sonra tanı, yaz ve en sonunda söyle.
 * Amaç konuşmak olduğu için XP sırayla artar; en çok puan konuşmadan gelir.
 * İleride "konuşmada belli puanı geçmeden sonraki çiçek açılmasın" kuralı bu tablodan beslenecek.
 */
export const BECERI_SIRASI: readonly Beceri[] = ["listening", "reading", "writing", "speaking"];

export const BECERI_ADI: Record<Beceri, string> = {
  listening: "Dinleme",
  reading: "Okuma",
  writing: "Yazma",
  speaking: "Konuşma",
};

/** Doğru cevap başına XP. Firestore kuralı xp'yi tam sayı ister: değerler tam sayı kalmalı. */
export const BECERI_XP: Record<Beceri, number> = {
  listening: 5,
  reading: 10,
  writing: 15,
  speaking: 20,
};

/** Kayıtta beceri yoksa çiçek ilk beceriyle (dinleme) açılır. */
export const ILK_BECERI: Beceri = BECERI_SIRASI[0]!;
