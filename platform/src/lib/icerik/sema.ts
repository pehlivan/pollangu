import { z } from "zod";

/** Bir yaprak: kalıba eklenen kelime/ifade ve Türkçe karşılığı olan cümle. */
export const OgeSema = z.object({
  kelime: z.string().trim().min(1),
  ceviri: z.string().trim().min(1),
  /**
   * Tam cümle, yalnız kalıp + yaprak birleşiminden farklıysa (Almanca'da fiil yer değiştirir:
   * "Ich habe noch nie" + "in Japan" → "Ich war noch nie in Japan"). Yoksa alan yoktur.
   */
  tam: z.string().trim().min(1).optional(),
  /** Tam cümlenin Türk harfleriyle okunuşu (Arapça: "Anâ tâlib"). Yalnız okunuş sütunu olan dillerde. */
  okunus: z.string().trim().min(1).optional(),
  /** Yalnız yaprağın (chip) okunuşu (Rusça/Arapça Tohum, tanışma ve chip'lerde): "studEnt". */
  kelimeOkunus: z.string().trim().min(1).optional(),
  /** Sınav Flower'larında: aynı anlamın başka yapıyla söylenişi (doğru cevaptan sonra gösterilir). */
  alternatif: z.string().trim().min(1).optional(),
  /** Sınav Flower'larında (diyalog): karşı tarafın cümlesi, Türkçe anlamın üstünde gösterilir. */
  karsi: z.string().trim().min(1).optional(),
});

/** Harf damlası: tanışmada gösterilen yeni harf ve okunuşu (Р = r). */
export const HarfDamlasiSema = z.object({ harf: z.string().trim().min(1), okunus: z.string().trim().min(1) });

/** Bir çiçek: merkezdeki kalıp ve etrafındaki yapraklar. */
export const KalipSema = z.object({
  /** Kaynak verideki grup adı ("Flower 01 | Daily routines"). İlerleme anahtarında kullanılır, değiştirilmemeli. */
  grup: z.string().trim().min(1),
  kalip: z.string().trim().min(1),
  ogeler: z.array(OgeSema).min(1),
  /** Kalıbın okunuşu (Rusça/Arapça Tohum): "ya". */
  kalipOkunus: z.string().trim().min(1).optional(),
  /** Bu çiçekte tanıtılan 1-2 harf (Rusça/Arapça). */
  harfDamlasi: z.array(HarfDamlasiSema).max(2).optional(),
  /** Kalıbın kuralı, öğrencinin ana dilinde kısa not (İngilizce → Türkçe kursu): çiçek açılınca gösterilir. */
  not: z.string().trim().min(1).optional(),
});

export const CefSema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

export const SeviyeSema = z.object({
  ad: z.string().trim().min(1),
  cef: CefSema,
  kaliplar: z.array(KalipSema).min(1),
});

export const DilKoduSema = z.string().regex(/^[a-z]{2,3}$/);

export const DersPaketiSema = z.object({
  surum: z.literal(1),
  kaynakDil: DilKoduSema,
  hedefDil: DilKoduSema,
  seviyeler: z.array(SeviyeSema).min(1),
});

export type Oge = z.infer<typeof OgeSema>;
export type Kalip = z.infer<typeof KalipSema>;
export type Seviye = z.infer<typeof SeviyeSema>;
export type DersPaketi = z.infer<typeof DersPaketiSema>;

/** Çevirisiz iskelet: ilerleme ve kilit hesapları yalnızca kalıp ve kelimeye bakar. */
export type OgeIskeleti = Pick<Oge, "kelime" | "tam">;
export type KalipIskeleti = Pick<Kalip, "grup" | "kalip"> & { ogeler: OgeIskeleti[] };
export type PaketIskeleti = Pick<DersPaketi, "kaynakDil" | "hedefDil"> & {
  seviyeler: (Pick<Seviye, "ad" | "cef"> & { kaliplar: KalipIskeleti[] })[];
};
