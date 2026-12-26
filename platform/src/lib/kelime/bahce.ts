import { z } from "zod";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import { cicekDurumu, type CicekPuanlari, type PuanSecenegi } from "@/lib/ogrenme/cicekPuani";
import { anlam, kategoride, type Kategori, type KelimeSozlugu, type SozlukKelimesi } from "./sozluk";

/**
 * Kullanıcının kelime koleksiyonu (Kelime Bahçem). Misafirde `localStorage["pollangu"].kelime`,
 * girişli kullanıcıda ayrıca Firestore `users/{uid}/kelime/bahce` belgesinin `k` alanı.
 * Anahtar kelime kimliğidir (sözlükteki lemma), böylece aynı kelime iki kez eklenmez.
 * Günler `gunNo` (yerel takvim günü) biçimindedir.
 */

export const DURUMLAR = ["o", "b", "t"] as const;
/** o: Learning (Öğreniyorum), b: Learned (Öğrendim), t: Needs practice (Tekrar etmeliyim). */
export type Durum = (typeof DURUMLAR)[number];
export const DURUM_ADI: Record<Durum, [string, string]> = {
  o: ["Learning", "Öğreniyorum"],
  b: ["Learned", "Öğrendim"],
  t: ["Needs Practice", "Tekrar etmeliyim"],
};

export const TekrarSema = z.object({
  /** Leitner kutusu (0–6). */
  k: z.number().int().min(0).max(6),
  /** Sonraki tekrar günü. */
  s: z.number().int(),
  /** Doğru / yanlış cevap sayısı. */
  d: z.number().int().min(0),
  y: z.number().int().min(0),
  /** Son tekrar günü. */
  t: z.number().int().optional(),
});

export const GirisSema = z.object({
  /** İlk öğrenildiği gün. */
  i: z.number().int(),
  /** Öğrenildiği çiçekler: çiçek kimliği → o çiçekle karşılaşılan (çiçeğin tamamlandığı) gün. */
  c: z.record(z.string(), z.number().int()),
  f: z.literal(1).optional(),
  d: z.enum(DURUMLAR).optional(),
  /** Favori/durum son değişiklik anı (ms); birleştirmede yenisi kazanır. */
  u: z.number().optional(),
  r: TekrarSema.optional(),
});

export type Tekrar = z.infer<typeof TekrarSema>;
export type Giris = z.infer<typeof GirisSema>;
export type KelimeBahcesi = Record<string, Giris>;

/** Ham veriyi (localStorage, Firestore) süzer: bozuk girişler atılır, geri kalanı korunur. */
export function bahceCoz(ham: unknown): KelimeBahcesi {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return {};
  const o: KelimeBahcesi = {};
  for (const [id, g] of Object.entries(ham)) {
    const s = GirisSema.safeParse(g);
    if (s.success) o[id] = s.data;
  }
  return o;
}

/** Firestore belgesindeki giriş sınırı (kuralda da aynı). */
export const AZAMI_KELIME = 5000;

/**
 * Bahçenin bir dile ait kısmı. Kelime Bahçem tek koleksiyondur: İngilizce kimlikler öneksizdir ("know"),
 * öbür dillerinkiler dil önekiyle başlar ("es:quedar"; bkz. scripts/kelime-liste.ts). Çiçek kimlikleri
 * ("0-12") dile göre değişmediği için çiçek hesapları her zaman tek dilin bahçesiyle yapılmalı.
 */
export function dilBahcesi(bahce: KelimeBahcesi, dil: string): KelimeBahcesi {
  const onek = `${dil}:`;
  const ait = (id: string) => (dil === "en" ? !/^[a-z]{2,3}:/.test(id) : id.startsWith(onek));
  return Object.fromEntries(Object.entries(bahce).filter(([id]) => ait(id)));
}

/** Bahçede kaydı olan çiçekler. */
export function islenenCicekler(bahce: KelimeBahcesi): Set<string> {
  const s = new Set<string>();
  for (const g of Object.values(bahce)) for (const c of Object.keys(g.c)) s.add(c);
  return s;
}

/**
 * Tamamlanan çiçeklerin kelimelerini bahçeye ekler. Var olan kelimeye yalnızca yeni çiçek
 * (ve karşılaşma günü) eklenir; ilk öğrenilme günü korunur, kopya oluşmaz.
 * Değişiklik yoksa aynı nesneyi döner.
 */
export function cicekleriEkle(
  bahce: KelimeBahcesi,
  sozluk: Pick<KelimeSozlugu, "cicekler">,
  tamamlanan: { id: string; gun: number }[],
): { bahce: KelimeBahcesi; yeni: string[] } {
  let sonuc = bahce;
  const yeni: string[] = [];
  for (const { id: cicek, gun } of tamamlanan) {
    for (const [kelime] of sozluk.cicekler[cicek] ?? []) {
      const g = sonuc[kelime];
      if (g && cicek in g.c) continue;
      if (sonuc === bahce) sonuc = { ...bahce };
      if (g) sonuc[kelime] = { ...g, i: Math.min(g.i, gun), c: { ...g.c, [cicek]: gun } };
      else {
        if (Object.keys(sonuc).length >= AZAMI_KELIME) continue;
        sonuc[kelime] = { i: gun, c: { [cicek]: gun } };
        yeni.push(kelime);
      }
    }
  }
  return { bahce: sonuc, yeni };
}

/**
 * İki bahçeyi birleştirir (misafir → hesap, cihazlar arası). Hiçbir kelime kaybolmaz:
 * ilk gün en erken olan, çiçekler birleşir (en erken gün), favori/durum son değiştirilen,
 * tekrar bilgisi daha çok tekrar edilmiş olan taraftan gelir.
 */
export function bahceBirlestir(a: KelimeBahcesi | undefined, b: KelimeBahcesi | undefined): KelimeBahcesi {
  const o: KelimeBahcesi = { ...(a ?? {}) };
  for (const [id, y] of Object.entries(b ?? {})) {
    const x = o[id];
    if (!x) {
      o[id] = y;
      continue;
    }
    const c = { ...x.c };
    for (const [k, gun] of Object.entries(y.c)) c[k] = k in c ? Math.min(c[k]!, gun) : gun;
    const tercih = (y.u ?? 0) > (x.u ?? 0) ? y : x;
    const sayi = (r?: Tekrar) => (r ? r.d + r.y : -1);
    const r = sayi(y.r) > sayi(x.r) ? y.r : x.r;
    const g: Giris = { i: Math.min(x.i, y.i), c };
    if (tercih.f) g.f = 1;
    if (tercih.d) g.d = tercih.d;
    if (tercih.u) g.u = tercih.u;
    if (r) g.r = r;
    o[id] = g;
  }
  return o;
}

/** Bahçedeki bir kelime: sözlük bilgisi + kullanıcının kaydı. */
export type BahceKelimesi = { id: string; s: SozlukKelimesi; g: Giris };

export function bahceKelimeleri(bahce: KelimeBahcesi, sozluk: Pick<KelimeSozlugu, "kelimeler">): BahceKelimesi[] {
  return Object.entries(bahce)
    .filter(([id]) => sozluk.kelimeler[id])
    .map(([id, g]) => ({ id, s: sozluk.kelimeler[id]!, g }));
}

/** Son kaç günde öğrenilenler "yeni" sayılır. */
export const YENI_GUN = 7;

export const ALT_FILTRELER = ["hepsi", "yeni", "tekrar", "zor", "o", "b", "t"] as const;
export type AltFiltre = (typeof ALT_FILTRELER)[number];

/** Tekrar zamanı gelmiş mi (hiç tekrar edilmediyse öğrenildiği günün ertesi). */
export const tekrarZamani = (g: Giris, bugun: number): boolean => (g.r ? g.r.s : g.i + 1) <= bugun || g.d === "t";

/**
 * Zorlandığı kelime: tekrarda bir kez bile yanlış bilindiyse girer (yanlış kutuyu 0'a indirir);
 * sonra art arda 2 kez doğru bilinince (kutu ≥ 2) ya da "Öğrendim" işaretlenince çıkar.
 */
export const ZOR_CIKIS_KUTUSU = 2;
export const zorMu = (g: Giris): boolean => !!g.r && g.r.y >= 1 && g.r.k < ZOR_CIKIS_KUTUSU;

export function altFiltrede(g: Giris, f: AltFiltre, bugun: number): boolean {
  switch (f) {
    case "hepsi":
      return true;
    case "yeni":
      return bugun - g.i < YENI_GUN;
    case "tekrar":
      return tekrarZamani(g, bugun);
    case "zor":
      return zorMu(g);
    default:
      return (g.d ?? "o") === f;
  }
}

/** Aramada eşleşme: İngilizce biçim, kimlik ya da ana dildeki anlam (büyük/küçük harf, aksan duyarsız). */
export function aramayaUyar(k: BahceKelimesi, arama: string, anaDil?: string): boolean {
  const n = (s: string) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
  const a = n(arama.trim());
  if (!a) return true;
  return [k.s.w, k.id, anlam(k.s, anaDil) ?? ""].some((s) => n(s).includes(a));
}

/** Her kategorideki kelime sayısı. */
export function kategoriSayilari(liste: BahceKelimesi[]): Record<Kategori, number> {
  const o = { all: 0, noun: 0, verb: 0, adjective: 0, adverb: 0, other: 0, phrase: 0, favorite: 0 };
  for (const k of liste) for (const c of Object.keys(o) as Kategori[]) if (kategoride(k.s, c, !!k.g.f)) o[c]++;
  return o;
}

/** Sıralama: en yeni öğrenilen önce, sonra alfabetik. */
export const yeniOnce = (a: BahceKelimesi, b: BahceKelimesi): number =>
  b.g.i - a.g.i || a.s.w.localeCompare(b.s.w, "en");

/** Favori/durum değişikliği. */
export function girisGuncelle(bahce: KelimeBahcesi, id: string, degisim: { f?: boolean; d?: Durum }): KelimeBahcesi {
  const g = bahce[id];
  if (!g) return bahce;
  const yeni: Giris = { ...g, u: Date.now() };
  if (degisim.f !== undefined) {
    if (degisim.f) yeni.f = 1;
    else delete yeni.f;
  }
  if (degisim.d) yeni.d = degisim.d;
  return { ...bahce, [id]: yeni };
}

/**
 * Tamamlanan çiçekler (8 yaprağın hepsi `done`): kimlik ve tamamlandığı gün
 * (yaprakların en son sulandığı gün; tarihi bilinmeyen eski kayıtlarda `bugun`).
 */
export function tamamlananCicekler(
  paket: Pick<PaketIskeleti, "seviyeler">,
  done: Record<string, true | number>,
  bugun: number,
): { id: string; gun: number }[] {
  const o: { id: string; gun: number }[] = [];
  paket.seviyeler.forEach((s, lv) =>
    s.kaliplar.forEach((p, k) => {
      let gun = 0;
      for (const oge of p.ogeler) {
        // İlk seviyede eski sürümün anahtarı (yalnız tam cümle) da sayılır (bkz. ogeBittiMi).
        const v = done[ilerlemeAnahtari(lv, p, oge)] ?? (lv === 0 ? done[tamCumle(p, oge)] : undefined);
        if (v === undefined) return;
        gun = Math.max(gun, typeof v === "number" && v >= 10_000 ? v : bugun);
      }
      o.push({ id: `${lv}-${k}`, gun: Math.min(gun, bugun) });
    }),
  );
  return o;
}

/**
 * Kelimeleri Kelime Bahçem'e geçen çiçekler: çiçek açınca (her becerinin yarısı ya da %70 puan,
 * bkz. `cicekDurumu`) ya da 8 yaprağın hepsi tamamlanınca. Gün: çiçeğin en son sulandığı gün
 * (tarihi bilinmeyen kayıtlarda `bugun`).
 */
export function bahceyeGirenCicekler(
  paket: Pick<PaketIskeleti, "seviyeler">,
  ilerleme: { done: Record<string, true | number>; puan?: CicekPuanlari },
  bugun: number,
  secenek: PuanSecenegi = {},
): { id: string; gun: number }[] {
  const tamam = new Map(tamamlananCicekler(paket, ilerleme.done, bugun).map((c) => [c.id, c.gun]));
  const o: { id: string; gun: number }[] = [];
  paket.seviyeler.forEach((s, lv) =>
    s.kaliplar.forEach((p, k) => {
      const id = `${lv}-${k}`;
      const t = tamam.get(id);
      if (t !== undefined) return void o.push({ id, gun: t });
      if (!cicekDurumu(ilerleme.puan, lv, p, secenek).acti) return;
      let gun = 0;
      for (const oge of p.ogeler) {
        const v = ilerleme.done[ilerlemeAnahtari(lv, p, oge)];
        if (typeof v === "number" && v >= 10_000) gun = Math.max(gun, v);
      }
      o.push({ id, gun: gun ? Math.min(gun, bugun) : bugun });
    }),
  );
  return o;
}

/** Bugün ve Bahçe kartları için: bahçedeki kelime sayısı, bugün tekrar zamanı gelenler, yarın eklenecekler. */
export function tazeleOzeti(bahce: KelimeBahcesi, bugun: number): { toplam: number; tekrar: number; yarin: number } {
  let tekrar = 0;
  let yarin = 0;
  const girisler = Object.values(bahce);
  for (const g of girisler) {
    if (tekrarZamani(g, bugun)) tekrar++;
    else if (tekrarZamani(g, bugun + 1)) yarin++;
  }
  return { toplam: girisler.length, tekrar, yarin };
}
