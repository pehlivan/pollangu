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

/**
 * Puan kuralları (2026-12): rastgele basmak işe yaramasın diye yanlış cevap puan götürür.
 * - Yanlış cevap: o becerinin XP'sinin yarısı düşer (Okuma 10 → -5). Toplam XP sıfırın altına inmez.
 * - İkinci (ya da sonraki) denemede doğru: yarım XP.
 * - Arka arkaya 3 ilk denemede doğru: küçük bonus. Yanlış seriyi sıfırlar.
 * Günlük sulama serisi (💧) bu kurallardan etkilenmez.
 * Yarım değerler yukarı yuvarlanır (Firestore xp'yi tam sayı ister): 5 → 3, 15 → 8.
 */
export const yarimXp = (b: Beceri): number => Math.ceil(BECERI_XP[b] / 2);

/** Yanlış cevapta düşen XP. */
export const YANLIS_CEZASI: Record<Beceri, number> = {
  listening: yarimXp("listening"),
  reading: yarimXp("reading"),
  writing: yarimXp("writing"),
  speaking: yarimXp("speaking"),
};

/** Doğru cevapta kazanılan XP: ilk denemede tam, sonra yarım. */
export const dogruXp = (b: Beceri, oncekiYanlis: number): number => (oncekiYanlis > 0 ? yarimXp(b) : BECERI_XP[b]);

/** Bonus için gereken arka arkaya ilk denemede doğru sayısı. */
export const SERI_UZUNLUGU = 3;
/** Her 3'lü seride verilen bonus XP. */
export const SERI_BONUSU = 5;

/**
 * Cevap serisini ilerletir. Yalnız ilk denemede doğru seriyi büyütür; yanlış sıfırlar.
 * Her 3., 6., 9. … doğruda bonus verilir.
 */
export function seriIlerlet(seri: number, ilkDenemedeDogru: boolean): { seri: number; bonus: number } {
  if (!ilkDenemedeDogru) return { seri: 0, bonus: 0 };
  const n = seri + 1;
  return { seri: n, bonus: n % SERI_UZUNLUGU === 0 ? SERI_BONUSU : 0 };
}

/** XP'ye değişim uygular; sonuç asla sıfırın altına inmez. */
export const xpUygula = (xp: number, degisim: number): number => Math.max(0, Math.round(xp + degisim));
