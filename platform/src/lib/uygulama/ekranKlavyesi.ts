/**
 * Latin dışı alfabeler için ekran klavyesi düzenleri (yazma becerisi).
 *
 * - Rusça: gerçek Rus klavyesi (ЙЦУКЕН). Bilgisayara Rusça klavye eklenince tuş yerleri aynı kalır.
 * - Arapça: yeni başlayan için alfabe sırası; sık karışan hemzeli harfler ve ة/ى ayrı satırda.
 *   Harekeler isteğe bağlı satırdadır (cevap kontrolü harekeleri zaten yok sayar).
 *
 * `fizikselTus`: ekran klavyesi açıkken bilgisayar klavyesindeki tuş (KeyboardEvent.code) hedef
 * harfi yazar. Rusçada ЙЦУКЕН, Arapçada standart Arapça (101) düzeni kullanılır.
 */

export type KlavyeDuzeni = {
  /** Harf satırları, ekranda yukarıdan aşağı. Arapça sağdan sola dizilir (dir="rtl"). */
  satirlar: string[][];
  /** İsteğe bağlı işaret satırı (Arapça harekeler). */
  isaretler?: string[];
  /** code → harf; Shift ile basılınca `shift` tablosu önce bakılır. */
  fiziksel: Record<string, string>;
  shift?: Record<string, string>;
  /** Kullanıcının zaten bu alfabeyle yazdığını anlamak için (sistem klavyesi Arapça/Rusça ise). */
  alfabe: RegExp;
  /** Fiziksel klavye açıklaması (ipucu metni). */
  fizikselAd: string;
};

const RUSCA: KlavyeDuzeni = {
  satirlar: [
    ["й", "ц", "у", "к", "е", "н", "г", "ш", "щ", "з", "х", "ъ"],
    ["ф", "ы", "в", "а", "п", "р", "о", "л", "д", "ж", "э"],
    ["я", "ч", "с", "м", "и", "т", "ь", "б", "ю", "ё"],
  ],
  fiziksel: {
    KeyQ: "й",
    KeyW: "ц",
    KeyE: "у",
    KeyR: "к",
    KeyT: "е",
    KeyY: "н",
    KeyU: "г",
    KeyI: "ш",
    KeyO: "щ",
    KeyP: "з",
    BracketLeft: "х",
    BracketRight: "ъ",
    KeyA: "ф",
    KeyS: "ы",
    KeyD: "в",
    KeyF: "а",
    KeyG: "п",
    KeyH: "р",
    KeyJ: "о",
    KeyK: "л",
    KeyL: "д",
    Semicolon: "ж",
    Quote: "э",
    KeyZ: "я",
    KeyX: "ч",
    KeyC: "с",
    KeyV: "м",
    KeyB: "и",
    KeyN: "т",
    KeyM: "ь",
    Comma: "б",
    Period: "ю",
    Backquote: "ё",
  },
  alfabe: /\p{Script=Cyrillic}/u,
  fizikselAd: "Rusça (ЙЦУКЕН)",
};

const ARAPCA: KlavyeDuzeni = {
  satirlar: [
    ["ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر"],
    ["ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف"],
    ["ق", "ك", "ل", "م", "ن", "ه", "و", "ي"],
    ["ء", "أ", "إ", "آ", "ؤ", "ئ", "ة", "ى"],
  ],
  // fetha, kesra, damme, sükûn, şedde, tenvinler
  isaretler: ["َ", "ِ", "ُ", "ْ", "ّ", "ً", "ٍ", "ٌ"],
  fiziksel: {
    KeyQ: "ض",
    KeyW: "ص",
    KeyE: "ث",
    KeyR: "ق",
    KeyT: "ف",
    KeyY: "غ",
    KeyU: "ع",
    KeyI: "ه",
    KeyO: "خ",
    KeyP: "ح",
    BracketLeft: "ج",
    BracketRight: "د",
    KeyA: "ش",
    KeyS: "س",
    KeyD: "ي",
    KeyF: "ب",
    KeyG: "ل",
    KeyH: "ا",
    KeyJ: "ت",
    KeyK: "ن",
    KeyL: "م",
    Semicolon: "ك",
    Quote: "ط",
    KeyZ: "ئ",
    KeyX: "ء",
    KeyC: "ؤ",
    KeyV: "ر",
    KeyB: "لا",
    KeyN: "ى",
    KeyM: "ة",
    Comma: "و",
    Period: "ز",
    Slash: "ظ",
    Backquote: "ذ",
  },
  shift: {
    KeyQ: "َ",
    KeyW: "ً",
    KeyE: "ُ",
    KeyR: "ٌ",
    KeyA: "ِ",
    KeyS: "ٍ",
    KeyX: "ْ",
    KeyH: "أ",
    KeyY: "إ",
    KeyN: "آ",
    KeyG: "لأ",
    KeyT: "لإ",
    KeyB: "لآ",
    Backquote: "ّ",
    Slash: "؟",
    KeyK: "،",
  },
  alfabe: /\p{Script=Arabic}/u,
  fizikselAd: "standart Arapça",
};

const DUZENLER: Record<string, KlavyeDuzeni> = { ru: RUSCA, ar: ARAPCA };

/** Bu dil için ekran klavyesi var mı (Latin dışı alfabe)? */
export function klavyeDuzeni(dil: string): KlavyeDuzeni | undefined {
  return DUZENLER[dil];
}

/**
 * Bilgisayar klavyesindeki tuşun hedef harfi; dönüşüm gerekmiyorsa undefined.
 * Sistem klavyesi zaten hedef alfabedeyse (e.key Arapça/Kiril) ya da Ctrl/Alt/Meta basılıysa
 * tarayıcının kendi davranışı korunur.
 */
export function fizikselHarf(
  duzen: KlavyeDuzeni,
  e: { code: string; key: string; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean },
): string | undefined {
  if (e.ctrlKey || e.altKey || e.metaKey) return undefined;
  if (e.key.length !== 1 || duzen.alfabe.test(e.key)) return undefined;
  return (e.shiftKey ? duzen.shift?.[e.code] : undefined) ?? duzen.fiziksel[e.code];
}
