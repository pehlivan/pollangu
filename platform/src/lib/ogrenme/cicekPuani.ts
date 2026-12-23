import type { KalipIskeleti as Kalip } from "@/lib/icerik/sema";

/**
 * Çiçek puanı kuralı (2026-12): bir çiçekten sonrakine geçmek için çiçeğin TOPLAM puanı yeterli olmalı.
 *
 * Her çiçekte her beceri bir taç yaprağıdır. Bir becerinin puanı, o beceride her cümle için alınan
 * en iyi sonuçtur: ilk denemede doğru tam XP, sonraki denemede doğru yarım XP, atlanan/bilinmeyen 0.
 * 8 cümlelik bir çiçekte en fazla: Dinleme 40, Okuma 80, Yazma 120, Konuşma 160 = 400.
 *
 * Çiçek açar (sonraki çiçek açılır), eğer (2026-12-23) her becerinin yarısında (8 cümlede 4) doğru cevap
 * varsa (ikinci denemede doğru da sayılır; 4. doğrudan sonra oyunda "sıradaki beceriye geç" ara ekranı çıkar)
 * YA DA toplam en az %70 ise (280 / 400; eski kural, onunla açılmış çiçeklerin sonrası kilitlenmesin diye).
 * Konuşma tanıma çalışmıyorsa Konuşma yerine Yazma sayılır (aşağıda).
 * Toplam %90'ı geçerse çiçek "tam açmış" sayılır ve bir kez +20 XP verilir.
 *
 * Yanlış cevap cezası (beceri.ts) toplam XP'den düşer; çiçek puanını düşürmez. Tekrar oynamak
 * yalnız daha iyi sonucu yazar, kötü bir tur eski puanı silmez.
 */

/** Beceriler, kayıttaki sırayla (BECERI_SIRASI ile aynı). */
export const PUAN_BECERILERI = ["listening", "reading", "writing", "speaking"] as const;
export type PuanBecerisi = (typeof PUAN_BECERILERI)[number];

/** Doğru cevap başına tam XP (beceri.ts BECERI_XP ile aynı tutulmalı; test denetler). */
export const PUAN_XP: Record<PuanBecerisi, number> = { listening: 5, reading: 10, writing: 15, speaking: 20 };

/** Çiçeğin toplamının bu oranı dolmalı. */
export const ACMA_ORANI = 0.7;
/** Her becerinin bu kadar cümlesi doğruysa da çiçek açar (8 cümlede 4). */
export const acmaYaprak = (n: number) => Math.ceil(n / 2);
/** Bu oranın üstü "tam açmış". */
export const TAM_ORANI = 0.9;
/** Tam açan çiçeğe bir kez verilen bonus XP. */
export const TAM_BONUSU = 20;

/** Cümle sonucu: 0 yok, 1 ikinci denemede doğru (yarım), 2 ilk denemede doğru (tam). */
export type CumleSonucu = 0 | 1 | 2;

/**
 * Saklanan biçim: çiçek anahtarı → "LLLLLLLL.RRRRRRRR.WWWWWWWW.SSSSSSSS" (+ "!" tam açma bonusu verildiyse).
 * Her karakter bir cümlenin (içerikteki sırayla) o becerideki en iyi sonucudur: 0, 1, 2.
 * Kısa tutuldu: 450 çiçek × ~36 karakter, Firestore belgesinde rahatça yer alır.
 */
export type CicekPuanlari = Record<string, string>;

/** Çiçeğin puan anahtarı: `seviye|Grup|Kalıp` (cümle anahtarıyla aynı aile). */
export const cicekAnahtari = (seviye: number, kalip: Pick<Kalip, "grup" | "kalip">): string =>
  `${seviye}|${kalip.grup}|${kalip.kalip}`;

export type CicekKaydi = { sonuc: Record<PuanBecerisi, CumleSonucu[]>; bonus: boolean };

/** Saklanan metni çözer; eksik/bozuk kısımlar 0 sayılır. */
export function kayitCozCicek(metin: string | undefined, n: number): CicekKaydi {
  const bonus = !!metin?.endsWith("!");
  const parcalar = (metin ?? "").replace(/!$/, "").split(".");
  const sonuc = {} as Record<PuanBecerisi, CumleSonucu[]>;
  PUAN_BECERILERI.forEach((b, i) => {
    const p = parcalar[i] ?? "";
    sonuc[b] = Array.from({ length: n }, (_, j) => {
      const c = p[j];
      return c === "2" ? 2 : c === "1" ? 1 : 0;
    });
  });
  return { sonuc, bonus };
}

export const kayitYazCicek = (k: CicekKaydi): string =>
  PUAN_BECERILERI.map((b) => k.sonuc[b].join("")).join(".") + (k.bonus ? "!" : "");

const yarim = (xp: number) => Math.ceil(xp / 2);

/** Bir becerinin puan dökümü. */
export type BeceriPuani = {
  beceri: PuanBecerisi;
  puan: number;
  enFazla: number;
  /** Yaprak tamamen doldu (bu beceride her cümle ilk denemede doğru). */
  tamam: boolean;
  /** Bu beceride doğru cevaplanmış cümle sayısı (ilk ya da sonraki denemede). */
  dogru: number;
  /** Açma için yeterli doğru var (`acmaYaprak`). */
  yarim: boolean;
  /** Konuşma bu cihazda çalışmadığı için yerine Yazma sayıldı. */
  yerine?: PuanBecerisi;
};

/**
 * Konuşma tanıma çalışmayan öğrenci (Firefox, mikrofon yok ya da hatalı) çiçekte takılmasın:
 * Konuşma yaprağı yerine Yazma puanı ölçeklenerek sayılır (Yazma 120/120 → Konuşma 160/160).
 * Yazma çalışılmadan Konuşma yaprağı dolmaz; böylece üretim hiçbir zaman atlanmaz.
 */
export type PuanSecenegi = { konusmaYok?: boolean };

export type CicekDurumu = {
  beceriler: BeceriPuani[];
  toplam: number;
  enFazla: number;
  /** Açmak için gereken toplam. */
  esik: number;
  /** Tam açmak için gereken toplam. */
  tamEsik: number;
  /** Çiçek açtı: sonraki çiçek açılır. */
  acti: boolean;
  /** Tam açtı (%90+). */
  tam: boolean;
  bonusVerildi: boolean;
  /** Henüz tam dolmamış ilk beceri (öğrenme sırasıyla); hepsi doluysa `null`. */
  eksikBeceri: BeceriPuani | null;
  /** Açma için gereken doğru sayısına (yarıya) ulaşmamış ilk beceri; hepsi ulaştıysa `null`. */
  yarimEksik: BeceriPuani | null;
  /** Beceri başına açma için gereken doğru cümle sayısı. */
  acmaYaprak: number;
};

export function cicekDurumu(
  puanlar: CicekPuanlari | undefined,
  seviye: number,
  kalip: Kalip,
  secenek: PuanSecenegi = {},
): CicekDurumu {
  const n = kalip.ogeler.length;
  const k = kayitCozCicek(puanlar?.[cicekAnahtari(seviye, kalip)], n);
  const ham = (b: PuanBecerisi) => {
    const xp = PUAN_XP[b];
    return k.sonuc[b].reduce<number>((t, s) => t + (s === 2 ? xp : s === 1 ? yarim(xp) : 0), 0);
  };
  const say = (b: PuanBecerisi) => k.sonuc[b].filter((s) => s > 0).length;
  const m = acmaYaprak(n);
  const beceriler = PUAN_BECERILERI.map((b): BeceriPuani => {
    const enFazla = n * PUAN_XP[b];
    if (b === "speaking" && secenek.konusmaYok) {
      // Gerçek konuşma puanı varsa o da sayılır: ikisinden büyüğü.
      const yazma = Math.round((ham("writing") * PUAN_XP.speaking) / PUAN_XP.writing);
      const puan = Math.max(ham(b), yazma);
      const dogru = Math.max(say(b), say("writing"));
      return {
        beceri: b,
        puan,
        enFazla,
        tamam: puan >= enFazla,
        dogru,
        yarim: dogru >= m,
        ...(puan > ham(b) ? { yerine: "writing" } : {}),
      };
    }
    const puan = ham(b);
    const dogru = say(b);
    return { beceri: b, puan, enFazla, tamam: puan >= enFazla, dogru, yarim: dogru >= m };
  });
  const toplam = beceriler.reduce((t, b) => t + b.puan, 0);
  const enFazla = beceriler.reduce((t, b) => t + b.enFazla, 0);
  const esik = Math.ceil(enFazla * ACMA_ORANI);
  const tamEsik = Math.ceil(enFazla * TAM_ORANI);
  const acti = n > 0 && (beceriler.every((b) => b.yarim) || toplam >= esik);
  return {
    beceriler,
    toplam,
    enFazla,
    esik,
    tamEsik,
    acti,
    tam: acti && toplam >= tamEsik,
    bonusVerildi: k.bonus,
    eksikBeceri: beceriler.find((b) => !b.tamam) ?? null,
    yarimEksik: beceriler.find((b) => !b.yarim) ?? null,
    acmaYaprak: m,
  };
}

/**
 * Bu doğru cevapla beceri açma sayısına (8 cümlede 4) ilk kez ulaşıyor mu: oyunda ara ekran ("sıradaki
 * beceriye geç ya da devam et") bunun üzerine çıkar. Kayıttan ÖNCE çağrılır; zaten doğru olan cümle sayılmaz.
 */
export function yarimaUlasiyorMu(
  puanlar: CicekPuanlari | undefined,
  seviye: number,
  kalip: Kalip,
  beceri: PuanBecerisi,
  i: number,
): boolean {
  const n = kalip.ogeler.length;
  const sonuc = kayitCozCicek(puanlar?.[cicekAnahtari(seviye, kalip)], n).sonuc[beceri];
  const once = sonuc.filter((s) => s > 0).length;
  const m = acmaYaprak(n);
  return once < m && (sonuc[i] ?? 0) === 0 && once + 1 >= m;
}

/**
 * Bir cevabı kaydeder: o cümlenin o becerideki sonucu yalnız iyileşirse değişir.
 * Değişiklik yoksa aynı nesneyi döndürür (gereksiz yazma olmasın).
 */
export function sonucYaz(
  puanlar: CicekPuanlari | undefined,
  seviye: number,
  kalip: Kalip,
  ogeIndeksi: number,
  beceri: PuanBecerisi,
  sonuc: CumleSonucu,
): CicekPuanlari {
  const o = puanlar ?? {};
  const a = cicekAnahtari(seviye, kalip);
  const k = kayitCozCicek(o[a], kalip.ogeler.length);
  if (ogeIndeksi < 0 || ogeIndeksi >= kalip.ogeler.length || k.sonuc[beceri][ogeIndeksi]! >= sonuc) return o;
  k.sonuc[beceri][ogeIndeksi] = sonuc;
  return { ...o, [a]: kayitYazCicek(k) };
}

/** Tam açma bonusunun verildiğini işaretler (bir kez). */
export function bonusIsaretle(puanlar: CicekPuanlari | undefined, seviye: number, kalip: Kalip): CicekPuanlari {
  const o = puanlar ?? {};
  const a = cicekAnahtari(seviye, kalip);
  const k = kayitCozCicek(o[a], kalip.ogeler.length);
  if (k.bonus) return o;
  return { ...o, [a]: kayitYazCicek({ ...k, bonus: true }) };
}

/** İki cihazın puanlarını birleştirir: her cümlede en iyi sonuç, bonus işareti ikisinden biri varsa. */
export function puanBirlestir(a: CicekPuanlari | undefined, b: CicekPuanlari | undefined): CicekPuanlari | undefined {
  if (!a) return b;
  if (!b) return a;
  const o: CicekPuanlari = { ...a };
  for (const [anahtar, v] of Object.entries(b)) {
    const u = o[anahtar];
    if (u === undefined) {
      o[anahtar] = v;
      continue;
    }
    const n = Math.max(
      ...[u, v].flatMap((m) =>
        m
          .replace(/!$/, "")
          .split(".")
          .map((p) => p.length),
      ),
    );
    const x = kayitCozCicek(u, n);
    const y = kayitCozCicek(v, n);
    const sonuc = {} as CicekKaydi["sonuc"];
    for (const bc of PUAN_BECERILERI)
      sonuc[bc] = x.sonuc[bc].map((s, i) => Math.max(s, y.sonuc[bc][i]!) as CumleSonucu);
    o[anahtar] = kayitYazCicek({ sonuc, bonus: x.bonus || y.bonus });
  }
  return o;
}

/** Saklanan puanları süzer (bozuk değerler atılır). */
export function puanlarCoz(ham: unknown): CicekPuanlari | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: CicekPuanlari = {};
  for (const [a, v] of Object.entries(ham))
    if (typeof v === "string" && v.length <= 200 && /^[012.]*!?$/.test(v)) o[a] = v;
  return Object.keys(o).length ? o : undefined;
}

/**
 * Çiçeğe girerken önerilen beceri: çiçek açtıysa `null` (öğrencinin son seçtiği beceri kalır); yoksa
 * öğrenme sırasıyla (Dinleme → Okuma → Yazma → Konuşma) açma sayısına (4 doğru) ulaşmamış ilk beceri.
 */
export function onerilenBeceri(d: CicekDurumu): PuanBecerisi | null {
  if (d.acti) return null;
  return (d.yarimEksik ?? d.eksikBeceri)?.beceri ?? null;
}
