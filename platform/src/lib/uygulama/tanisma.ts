/**
 * Tohum tanışma akışı ve okunuş ayarları (tek ayar dosyası).
 *
 * Tanışma (yalnız TANISMA_DILLERI): çiçeğe ilk girişte 8 yaprak dolu gelir; yaprağa dokununca cümle okunur, alt kart cümleyi,
 * okunuşu, anlamı (ve harf damlasını) gösterir. TANISMA_ATLA_ESIGI yaprak dinlenince göbek "Başla" olur;
 * 8/8'de Dinleme başlar. Tanışma XP ve seri sayacını değiştirmez; görüldüğü bu cihazda saklanır.
 */

/** Tanışma şimdilik yalnız Latin dışı alfabeli dillerde (Rusça, Arapça). */
export const TANISMA_DILLERI: ReadonlySet<string> = new Set(["ru", "ar"]);
export const tanismaVarMi = (dil: string) => TANISMA_DILLERI.has(dil);

/** Bu kadar yaprak dinlenince göbek "Başla" olur. */
export const TANISMA_ATLA_ESIGI = 4;
/** Ses okunamazsa (dosya/ses yok) yaprak bu kadar sonra dinlenmiş sayılır. */
export const DINLENDI_YEDEK_MS = 1500;
/** Tanışma bitince yaprakların kapanma süresi. */
export const KAPANMA_MS = 350;
/** Tohum'da bu çiçeğe kadar (dahil) chip'te okunuş büyük, yazı küçük. */
export const OKUNUS_ONDE_SON_CICEK = 30;
/** Tohum'da bu çiçeğe kadar (dahil) chip'te yazı ve okunuş eşit. */
export const OKUNUS_ESIT_SON_CICEK = 90;

/** tam: chip, alt kart ve konuşma kartında; kart: yalnız alt kartta; yok: hiç. */
export type OkunusModu = "tam" | "kart" | "yok";
const OKUNUS_MODU: Record<string, OkunusModu> = { ru: "tam", ar: "tam" };
export const okunusModu = (dil: string): OkunusModu => OKUNUS_MODU[dil] ?? "yok";

/** Chip / konuşma kartında yazı ile okunuşun yerleşimi. */
export type OkunusDuzeni = "onde" | "esit" | "basili" | "yazi" | "yok";

/**
 * sv: seviye (0 Tohum), k: çiçek sırası (0'dan). yer: chip mi, konuşma kartı mı.
 * Tohum 1-30 okunuş önde, 31-90 eşit; Filiz okunuş uzun basınca; Çiçek ve üstü chip'te uzun basınca,
 * konuşma kartında yalnız yazı.
 */
export function okunusDuzeni(dil: string, sv: number, k: number, yer: "chip" | "konusma"): OkunusDuzeni {
  if (okunusModu(dil) !== "tam") return "yok";
  if (sv === 0) return k + 1 <= OKUNUS_ONDE_SON_CICEK ? "onde" : k + 1 <= OKUNUS_ESIT_SON_CICEK ? "esit" : "basili";
  if (sv === 1 || yer === "chip") return "basili";
  return "yazi";
}

export type OkunusParca = { t: string; vurgu?: boolean };

/**
 * Okunuşu ekrana hazırlar. Rusçada veride büyük harfle yazılmış vurgulu ünlü küçük ve kalın gösterilir
 * (tUrtsıi → t**u**rtsıi, uçİtel → uç**i**tel); küçültme Türkçe kuralıyla (I → ı, İ → i). Veri değişmez.
 */
export function okunusParcalari(metin: string, dil: string): OkunusParca[] {
  if (dil !== "ru") return [{ t: metin }];
  const o: OkunusParca[] = [];
  for (const h of metin) {
    const buyuk = h !== h.toLocaleLowerCase("tr");
    const son = o.at(-1);
    if (buyuk) o.push({ t: h.toLocaleLowerCase("tr"), vurgu: true });
    else if (son && !son.vurgu) son.t += h;
    else o.push({ t: h });
  }
  return o;
}

const ANAHTAR = "pl-tanisma";

/** Tanışmanın görüldüğü çiçekler: dil → çiçek anahtarı → tarih (YYYY-AA-GG). Yalnız bu cihazda. */
function oku(): Record<string, Record<string, string>> {
  try {
    const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** "*" anahtarı: tanışma hiç gösterilmez (uçtan uca testler eski akışı sınar). */
export const tanismaGorulduMu = (dil: string, cicek: string): boolean => {
  const v = oku();
  return !!v["*"] || !!v[dil]?.[cicek];
};

export function tanismaGoruldu(dil: string, cicek: string, tarih = new Date().toISOString().slice(0, 10)) {
  const v = oku();
  v[dil] = { ...v[dil], [cicek]: tarih };
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(v));
  } catch {
    // depolama dolu / kapalı: tanışma bir dahaki girişte yine gösterilir
  }
}
